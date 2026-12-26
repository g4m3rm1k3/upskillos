# Splines

High-degree interpolating polynomials can oscillate wildly unless the points are chosen carefully, and real data rarely come at Chebyshev points. **Splines** take a different route: join many low-degree polynomial pieces end to end, one between each pair of neighbouring data points, and make them meet smoothly. The name comes from the flexible strips of wood that draughtsmen bent through pins to draw ship hulls; a thin elastic strip settles into the shape that minimises its bending energy, and mathematically that shape is a cubic spline.

Splines are local: moving one data point changes the curve only nearby. They converge steadily as points are added, with no Runge phenomenon. And they are everywhere: in fonts and vector graphics, in camera paths for animation, in the yield curves banks use to price bonds, and in the interpolation routines of every scientific library.

This lesson starts with straight-line pieces, builds the cubic spline from scratch by solving a tridiagonal system, compares end conditions, shows the overshoot that smooth splines produce on monotone data and the shape-preserving alternative, and fits smoothing splines to noisy measurements.

Prerequisites: [polynomial interpolation](#/notebook-lab?lesson=math-interpolation), [Gaussian elimination](#/notebook-lab?lesson=math-gaussian-elimination) and [higher derivatives, jerk and curvature](#/notebook-lab?lesson=math-higher-derivatives). Run the demos in order: the first one imports the libraries the rest use.

## 1. Piecewise linear interpolation

The simplest spline joins neighbouring points with straight lines. On each piece of width h, the error of the line through the endpoints of a smooth function is at most h² max|f″|/8, from the interpolation error formula with two nodes. So halving h divides the error by four, whatever the number of points, and the error can never grow as points are added. The price is a corner at every data point: the slope jumps, so the curve is continuous but not smooth, which shows in plots and spoils any derivative computed from it.

::: math
\[ |f(x) - L(x)| \le \frac{h^2}{8}\max|f''| \quad\text{on each piece of width } h \]
In code: piecewise linear interpolation of Runge's function 1/(1 + 25x²) with n equally spaced pieces for n = 5 to 160, using np.interp; the maximum error, the error ratio when n doubles, and the bound h² max|f″|/8 (max |f″| = 50 at x = 0); the jump in slope at the data points for n = 20.
:::

Predict before running: with 160 pieces, will piecewise linear interpolation of Runge's function be accurate to about 10⁻², 10⁻⁴ or 10⁻⁸?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import interpolate

runge = lambda x: 1 / (1 + 25 * x ** 2)
xx = np.linspace(-1, 1, 20001)
rows, prev = [], None
for n in (5, 10, 20, 40, 80, 160):
    nodes = np.linspace(-1, 1, n + 1)
    err = np.abs(np.interp(xx, nodes, runge(nodes)) - runge(xx)).max()
    h = 2 / n
    rows.append({"pieces": n, "max error": f"{err:.2e}", "ratio": round(prev / err, 2) if prev else None, "bound h^2 * 50 / 8": f"{h * h * 50 / 8:.2e}"})
    prev = err
print(pd.DataFrame(rows).to_string(index=False))
nodes = np.linspace(-1, 1, 21)
slopes = np.diff(runge(nodes)) / np.diff(nodes)
print(f"n = 20: largest jump in slope at a data point {np.abs(np.diff(slopes)).max():.3f}")
```

```output
 pieces max error  ratio bound h^2 * 50 / 8
      5  5.00e-01    NaN           1.00e+00
     10  6.74e-02   7.41           2.50e-01
     20  4.18e-02   1.61           6.25e-02
     40  1.40e-02   2.98           1.56e-02
     80  3.80e-03   3.69           3.91e-03
    160  9.70e-04   3.92           9.77e-04
n = 20: largest jump in slope at a data point 4.000
```

The error falls steadily as pieces are added, approaching a ratio of 4 per doubling once the pieces are small enough to resolve the peak, and it always stays below the bound h² max|f″|/8. With 160 pieces the error is about 10⁻³: reliable but slow, since three more correct digits would need about thirty times as many points. And the curve has corners: at n = 20 the slope jumps by 4 at the sharpest data point, the peak. Cubic splines keep the reliability and remove the corners.

::: challenge Piecewise linear interpolation [easy]
Write `linear_interp(xs, ys, x)` returning the piecewise linear interpolant at a single point x, where xs is sorted and xs[0] ≤ x ≤ xs[-1]. Find the interval containing x and interpolate along its line. Do not use np.interp.
```python starter
def linear_interp(xs, ys, x):
    i = int(np.argmin(np.abs(np.asarray(xs) - x)))
    return float(ys[i])
```
```python solution
def linear_interp(xs, ys, x):
    xs = np.asarray(xs, float)
    i = int(np.searchsorted(xs, x, side="right")) - 1
    i = min(max(i, 0), len(xs) - 2)
    t = (x - xs[i]) / (xs[i + 1] - xs[i])
    return float((1 - t) * ys[i] + t * ys[i + 1])
```
```python test
assert abs(linear_interp([0, 1, 3], [0, 2, 8], 2.0) - 5.0) < 1e-12, "Half-way along the second segment."
assert abs(linear_interp([0, 1, 3], [0, 2, 8], 3.0) - 8.0) < 1e-12 and abs(linear_interp([0, 1, 3], [0, 2, 8], 0.0)) < 1e-12, "The endpoints."
_x = np.linspace(0, 1, 11)
assert abs(linear_interp(_x, _x ** 2, 0.33) - np.interp(0.33, _x, _x ** 2)) < 1e-12, "Agrees with np.interp."
"SUCCESS: You interpolated piecewise linearly."
```
Hint: Find i with xs[i] ≤ x ≤ xs[i + 1] (np.searchsorted helps), then mix ys[i] and ys[i + 1] in proportion to how far x is along the interval.
:::

## 2. Building a cubic spline

A **cubic spline** uses a cubic polynomial on each interval [xᵢ, xᵢ₊₁] and requires the pieces to match in value, slope and curvature at every interior data point. With n intervals that is 4n unknown coefficients; interpolation gives 2n conditions and smoothness at the n − 1 interior points gives 2(n − 1) more, leaving two to be chosen. The **natural** spline sets the second derivative to zero at both ends, as a free elastic strip does.

The neat way to compute it is to make the second derivatives Mᵢ at the nodes the unknowns. Matching slopes at each interior node then gives one linear equation linking Mᵢ₋₁, Mᵢ and Mᵢ₊₁, so the system is **tridiagonal**, and it can be solved in O(n) operations. Each piece is then written down directly from its end values and end curvatures.

::: math
\[ h_{i-1}M_{i-1} + 2(h_{i-1} + h_i)M_i + h_iM_{i+1} = 6\Big(\frac{y_{i+1} - y_i}{h_i} - \frac{y_i - y_{i-1}}{h_{i-1}}\Big), \qquad M_0 = M_n = 0 \ (\text{natural}) \]
In code: build the tridiagonal system for unequally spaced data, solve for the Mᵢ, evaluate the spline from the cubic formula on each interval; compare with SciPy's CubicSpline(bc_type="natural"); check continuity of the value, slope and second derivative at the interior nodes.
:::

Predict before running: at the interior nodes, will the third derivative of the spline also be continuous?

```python type
def natural_M(xs, ys):
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    n = len(xs) - 1
    h = np.diff(xs)
    A = np.zeros((n + 1, n + 1)); rhs = np.zeros(n + 1)
    A[0, 0] = A[n, n] = 1.0
    for i in range(1, n):
        A[i, i - 1], A[i, i], A[i, i + 1] = h[i - 1], 2 * (h[i - 1] + h[i]), h[i]
        rhs[i] = 6 * ((ys[i + 1] - ys[i]) / h[i] - (ys[i] - ys[i - 1]) / h[i - 1])
    return np.linalg.solve(A, rhs)
def spline_eval(xs, ys, M, x, deriv=0):
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    i = np.clip(np.searchsorted(xs, x, side="right") - 1, 0, len(xs) - 2)
    h = xs[i + 1] - xs[i]; a = xs[i + 1] - x; b = x - xs[i]
    if deriv == 0:
        return M[i] * a ** 3 / (6 * h) + M[i + 1] * b ** 3 / (6 * h) + (ys[i] / h - M[i] * h / 6) * a + (ys[i + 1] / h - M[i + 1] * h / 6) * b
    if deriv == 1:
        return -M[i] * a ** 2 / (2 * h) + M[i + 1] * b ** 2 / (2 * h) - (ys[i] / h - M[i] * h / 6) + (ys[i + 1] / h - M[i + 1] * h / 6)
    if deriv == 2:
        return M[i] * a / h + M[i + 1] * b / h
    return (M[i + 1] - M[i]) / h
xs = np.array([0.0, 0.7, 1.5, 2.0, 3.2, 4.0, 5.5])
ys = np.array([1.0, 2.2, 1.4, 1.9, 0.3, 0.8, 2.0])
M = natural_M(xs, ys)
cs = interpolate.CubicSpline(xs, ys, bc_type="natural")
grid = np.linspace(0, 5.5, 1001)
print(f"second derivatives at the nodes: {np.round(M, 5)}")
print(f"largest difference from SciPy's natural spline: {np.abs(spline_eval(xs, ys, M, grid) - cs(grid)).max():.1e}")
for d in range(4):
    left = spline_eval(xs, ys, M, xs[1:-1] - 1e-9, d)
    right = spline_eval(xs, ys, M, xs[1:-1] + 1e-9, d)
    print(f"derivative {d}: largest jump at interior nodes {np.abs(right - left).max():.2e}")
```

```output
second derivatives at the nodes: [ 0.      -7.65642  8.35442 -7.19269  5.23163 -0.68159  0.     ]
largest difference from SciPy's natural spline: 8.9e-16
derivative 0: largest jump at interior nodes 2.28e-09
derivative 1: largest jump at interior nodes 1.67e-08
derivative 2: largest jump at interior nodes 2.07e-08
derivative 3: largest jump at interior nodes 5.11e+01
```

The hand-built spline matches SciPy's natural cubic spline to rounding error, and its second derivatives are zero at both ends, as the natural condition demands. At the interior nodes the value, slope and second derivative are continuous (jumps at the level of 10⁻⁸ or less, from evaluating 10⁻⁹ on either side), but the third derivative jumps, because each piece is a different cubic with its own constant third derivative. That is the defining compromise of a cubic spline: smooth enough that the eye sees no joins and curvature changes gradually, flexible enough to follow any data.

::: challenge Natural spline curvatures [medium]
Write `spline_curvatures(xs, ys)` returning the array of second derivatives M₀, …, Mₙ of the natural cubic spline through the points, by setting up and solving the tridiagonal system (M₀ = Mₙ = 0).
```python starter
def spline_curvatures(xs, ys):
    return np.zeros(len(xs))
```
```python solution
def spline_curvatures(xs, ys):
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    n = len(xs) - 1
    h = np.diff(xs)
    A = np.zeros((n + 1, n + 1)); rhs = np.zeros(n + 1)
    A[0, 0] = A[n, n] = 1.0
    for i in range(1, n):
        A[i, i - 1], A[i, i], A[i, i + 1] = h[i - 1], 2 * (h[i - 1] + h[i]), h[i]
        rhs[i] = 6 * ((ys[i + 1] - ys[i]) / h[i] - (ys[i] - ys[i - 1]) / h[i - 1])
    return np.linalg.solve(A, rhs)
```
```python test
assert np.allclose(spline_curvatures([0, 1, 2, 3], [0, 1, 2, 3]), 0), "Straight-line data: no curvature."
_x = np.array([0.0, 1.0, 2.5, 3.0, 4.5]); _y = np.array([1.0, 0.0, 2.0, 1.5, 3.0])
_cs = interpolate.CubicSpline(_x, _y, bc_type="natural")
assert np.allclose(spline_curvatures(_x, _y), _cs(_x, 2)), "Matches SciPy's natural spline on uneven data."
"SUCCESS: You computed a spline's curvatures."
```
Hint: Row i (for 1 ≤ i ≤ n − 1) has h[i−1], 2(h[i−1] + h[i]), h[i] around the diagonal; the right-hand side is 6 times the change in slope at node i.
:::

## 3. End conditions

The two extra conditions matter near the ends. The natural condition M = 0 is right for a free elastic strip but wrong for most functions, whose second derivative is not zero at the ends; it introduces an error of order h² near the boundaries. The **clamped** condition prescribes the end slopes, if they are known. The **not-a-knot** condition, SciPy's default, requires the third derivative to be continuous at the second and second-to-last nodes, so the first two pieces are a single cubic; it needs no extra information and achieves the full O(h⁴) accuracy of cubic splines.

::: math
\[ \text{natural: } S''(x_0) = S''(x_n) = 0; \quad \text{clamped: } S'(x_0) = f'(x_0),\ S'(x_n) = f'(x_n); \quad \text{not-a-knot: } S''' \text{ continuous at } x_1, x_{n-1} \]
In code: interpolate f(x) = eˣ sin(3x) on [0, 2] with natural, not-a-knot and clamped (exact end slopes) cubic splines for 10 to 160 intervals; report the maximum error and the error ratio when the number of intervals doubles.
:::

Predict before running: when the number of intervals doubles, by what factor does the natural spline's maximum error fall?

```python type
fx = lambda x: np.exp(x) * np.sin(3 * x)
dfx = lambda x: np.exp(x) * (np.sin(3 * x) + 3 * np.cos(3 * x))
xx2 = np.linspace(0, 2, 20001)
rows = []
prev = {}
for n in (10, 20, 40, 80, 160):
    nodes = np.linspace(0, 2, n + 1)
    row = {"intervals": n}
    for name, bc in (("natural", "natural"), ("not-a-knot", "not-a-knot"), ("clamped", ((1, dfx(0.0)), (1, dfx(2.0))))):
        err = np.abs(interpolate.CubicSpline(nodes, fx(nodes), bc_type=bc)(xx2) - fx(xx2)).max()
        row[name] = f"{err:.2e}"
        row[name + " ratio"] = round(prev[name] / err, 1) if name in prev else None
        prev[name] = err
    rows.append(row)
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 intervals  natural  natural ratio not-a-knot  not-a-knot ratio  clamped  clamped ratio
        10 1.23e-01            NaN   2.21e-02               NaN 3.06e-03            NaN
        20 2.95e-02            4.2   1.79e-03              12.3 1.91e-04           16.0
        40 7.28e-03            4.0   1.22e-04              14.6 1.20e-05           16.0
        80 1.81e-03            4.0   7.93e-06              15.5 7.49e-07           16.0
       160 4.53e-04            4.0   5.03e-07              15.8 4.69e-08           16.0
```

The not-a-knot and clamped splines converge at the O(h⁴) rate, their errors falling by about 16 each time the intervals double, and by 160 intervals they are accurate to about 5 × 10⁻⁷ (not-a-knot) and 5 × 10⁻⁸ (clamped). The natural spline falls by only about 4 per doubling: its forced zero curvature at the ends is wrong for this function, whose second derivative at x = 2 is far from zero, and the resulting O(h²) error near the ends dominates. Unless the data really come from something with zero end curvature, the natural condition throws accuracy away, which is why SciPy defaults to not-a-knot.

## 4. Overshoot and shape-preserving interpolation

A cubic spline is smooth because it spreads information: each piece depends a little on every data point. That smoothness has a cost on data with sudden changes. Through monotone data with a step, such as a cumulative total or a valve's flow curve, a cubic spline overshoots, rising above the top level and dipping below the bottom, and it can even decrease where the data only increase. For data whose physical meaning forbids that, such as probabilities, concentrations or cumulative counts, **monotone piecewise cubic Hermite interpolation** (PCHIP) chooses the slopes at each node so that the curve never overshoots and stays monotone wherever the data are, at the cost of a discontinuous second derivative.

The natural cubic spline does have a beautiful optimality: among all smooth functions through the data, it has the smallest total squared curvature ∫ S″(x)² dx, the bending energy of the draughtsman's strip.

::: math
\[ \int_{x_0}^{x_n} S''(x)^2\,dx \le \int_{x_0}^{x_n} g''(x)^2\,dx \ \text{ for every } g \in C^2 \text{ through the data} \quad (\text{natural spline } S) \]
In code: step-like monotone data (a cumulative distribution sampled at 9 points); interpolate with a not-a-knot spline, a natural spline and PCHIP; report each curve's minimum and maximum and whether it ever decreases; then the bending energy ∫ g″² of the natural spline, the not-a-knot spline, PCHIP and the degree-8 polynomial through the same points.
:::

Predict before running: which interpolant will have the largest bending energy?

```python type
xd = np.array([0.0, 1.0, 2.0, 3.0, 3.5, 4.0, 5.0, 6.0, 7.0])
yd = np.array([0.0, 0.0, 0.02, 0.05, 0.5, 0.95, 0.98, 1.0, 1.0])
xg = np.linspace(0, 7, 7001)
curves = {"not-a-knot spline": interpolate.CubicSpline(xd, yd), "natural spline": interpolate.CubicSpline(xd, yd, bc_type="natural"),
          "PCHIP": interpolate.PchipInterpolator(xd, yd)}
poly = np.polynomial.Polynomial.fit(xd, yd, 8)
rows = []
for name, cv in curves.items():
    v = cv(xg)
    d2 = cv(xg, 2) if name != "PCHIP" else np.gradient(np.gradient(v, xg), xg)
    rows.append({"interpolant": name, "min": round(v.min(), 4), "max": round(v.max(), 4), "ever decreases": bool(np.any(np.diff(v) < -1e-12)),
                 "bending energy": round(np.trapezoid(d2 ** 2, xg) if hasattr(np, "trapezoid") else np.trapz(d2 ** 2, xg), 3)})
vp = poly(xg); d2p = poly.deriv(2)(xg)
rows.append({"interpolant": "degree-8 polynomial", "min": round(vp.min(), 4), "max": round(vp.max(), 4), "ever decreases": bool(np.any(np.diff(vp) < -1e-12)),
             "bending energy": round(np.trapezoid(d2p ** 2, xg) if hasattr(np, "trapezoid") else np.trapz(d2p ** 2, xg), 3)})
print(pd.DataFrame(rows).to_string(index=False))
fig, ax = plt.subplots(figsize=(6.5, 3.5))
ax.plot(xd, yd, "ko", label="data")
for name, cv in curves.items():
    ax.plot(xg, cv(xg), label=name)
ax.set_ylim(-0.3, 1.3); ax.legend(fontsize=8)
plt.show()
```

```output
        interpolant     min    max  ever decreases  bending energy
  not-a-knot spline -0.0574 1.0574            True           3.460
     natural spline -0.0561 1.0561            True           3.314
              PCHIP  0.0000 1.0000           False          11.111
degree-8 polynomial -0.6764 1.6764            True         174.748
```

Both cubic splines overshoot the step: they rise to about 1.06 and dip to about −0.06, and they decrease in places although the data never do, which for a cumulative probability is impossible. PCHIP stays between 0 and 1 and never decreases, because it limits each node's slope by the slopes of the neighbouring data. The bending energies show the trade-off: the natural spline has the smallest bending energy of all the interpolants, as the theorem guarantees, PCHIP pays more than three times as much for its monotonicity, with sharper bends at the corners of the step, and the degree-8 polynomial has by far the largest, about 50 times the natural spline's, because it wiggles to pass through every point. The right interpolant depends on what the data mean: smoothness for a camera path, shape preservation for a cumulative quantity.

## 5. Smoothing noisy data

Interpolating noisy measurements makes a spline follow every bit of noise. A **smoothing spline** gives up passing through the points: it chooses the smoothest curve, in the sense of bending energy, whose squared distance from the data is at most a budget s. With s = 0 it interpolates; as s grows it becomes smoother, until it is a straight line. A good rule when the noise standard deviation σ is known is s ≈ nσ², since the true curve itself would miss the data by about that much in total.

::: math
\[ \text{minimise } \int S''(x)^2\,dx \ \text{ subject to } \sum_{i}\big(y_i - S(x_i)\big)^2 \le s, \qquad s \approx n\sigma^2 \]
In code: 80 noisy samples of sin(2x) + 0.5x with σ = 0.2; SciPy's UnivariateSpline with s = 0 (interpolation), s = nσ²/10, nσ², 10nσ²; the maximum error against the true curve, the number of knots used, and the error in the estimated derivative.
:::

Predict before running: which smoothing level will estimate the derivative of the true curve best?

```python type
rng = np.random.default_rng(226)
n_pts, sigma = 80, 0.2
xn = np.sort(rng.uniform(0, 6, n_pts))
truth = lambda x: np.sin(2 * x) + 0.5 * x
dtruth = lambda x: 2 * np.cos(2 * x) + 0.5
yn = truth(xn) + rng.normal(0, sigma, n_pts)
xg2 = np.linspace(xn[0], xn[-1], 2001)
rows = []
fig, ax = plt.subplots(figsize=(6.5, 3.5))
ax.plot(xn, yn, "k.", label="noisy data")
for label, s in (("s = 0", 0.0), ("s = n sigma^2 / 10", n_pts * sigma ** 2 / 10), ("s = n sigma^2", n_pts * sigma ** 2), ("s = 10 n sigma^2", 10 * n_pts * sigma ** 2)):
    sp = interpolate.UnivariateSpline(xn, yn, s=s)
    rows.append({"smoothing": label, "knots": len(sp.get_knots()), "max error": round(np.abs(sp(xg2) - truth(xg2)).max(), 3),
                 "max derivative error": round(np.abs(sp.derivative()(xg2) - dtruth(xg2)).max(), 2)})
    if s > 0:
        ax.plot(xg2, sp(xg2), label=label)
ax.plot(xg2, truth(xg2), "k--", lw=1, label="true curve"); ax.legend(fontsize=8)
print(pd.DataFrame(rows).to_string(index=False))
plt.show()
```

```output
         smoothing  knots  max error  max derivative error
             s = 0     78      1.657                 77.59
s = n sigma^2 / 10     64      1.446                 71.25
     s = n sigma^2      8      0.213                  0.88
  s = 10 n sigma^2      2      1.117                  4.06
```

The interpolating spline (s = 0) uses a knot at nearly every data point and follows the noise exactly; between closely spaced noisy points it swings so hard that its error reaches 1.7, far more than the noise, and its derivative is off by up to 78, because differentiating amplifies the wiggles. With s = nσ²/10 the curve is still too wiggly. With s = nσ² it uses only 8 knots, stays within about 0.2 of the true curve, and gives by far the best derivative, within 0.9. With s = 10nσ² it is too stiff, a single cubic that flattens the oscillation, so its errors grow again. Choosing the smoothing level is the same bias–variance trade-off that appears throughout statistics, and when σ is unknown it is chosen by cross-validation.

## Reference: splines

- Piecewise linear: error ≤ h² max|f″|/8; corners at the nodes.
- Cubic spline: cubic pieces with continuous value, slope and curvature; tridiagonal system for the node curvatures Mᵢ.
- End conditions: natural (S″ = 0, O(h²) near ends), clamped (known slopes), not-a-knot (default, O(h⁴)).
- The natural spline minimises bending energy ∫ S″²; splines overshoot steps; PCHIP preserves monotonicity.
- Smoothing splines trade fidelity for smoothness; s ≈ nσ²; essential before differentiating noisy data.

As a transfer task, draw a smooth closed curve through ten points clicked around a shape by treating x and y as functions of a parameter t (cumulative chord length) and fitting a periodic cubic spline to each, then compute the curve's length and enclosed area with the shoelace formula on a fine sampling. The next lesson studies how derivatives are estimated from function values and why the step size cannot be made arbitrarily small: numerical differentiation and its errors.
