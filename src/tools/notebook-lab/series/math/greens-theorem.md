# Green's theorem

**Green's theorem** connects a line integral around a closed curve with a double integral over the region inside it. For a field F = (P, Q) and a region D whose boundary C is traversed anticlockwise, ∮_C P dx + Q dy = ∬_D (∂Q/∂x − ∂P/∂y) dA. In words: the circulation around the edge equals the total curl inside. The reason is the meaning of curl as circulation per unit area. Divide D into tiny squares; the circulation around each is its curl times its area; adding them up, every interior edge is traversed twice in opposite directions and cancels, leaving only the outer boundary.

There is a second form for flux: the outward flux across C equals the total divergence inside, ∮_C F · n ds = ∬_D div F dA. Both forms turn a boundary measurement into an interior one or the other way round, which is useful in both directions: area can be computed by walking around the edge, and a hard line integral can become an easy double integral.

This lesson checks the theorem numerically on several regions, computes areas from boundaries (the shoelace formula and the planimeter), uses the flux form, handles regions with holes and the singular vortex field, and computes the centroid and bending stiffness of a steel beam's cross-section from its outline alone.

Prerequisites: [line integrals and work](#/notebook-lab?lesson=math-line-integrals), [divergence and curl](#/notebook-lab?lesson=math-divergence-and-curl) and [double integrals](#/notebook-lab?lesson=math-double-integrals). Run the demos in order: the first one imports the libraries the rest use.

## 1. Checking the theorem

To check Green's theorem, compute both sides separately. The line integral uses a parametrisation r(t) of the boundary, anticlockwise: ∮ (P x′ + Q y′) dt. The double integral uses any convenient coordinates for the inside. If the theorem holds, the two must agree for every smooth field and every reasonable region.

::: math
\[ \oint_C P\,dx + Q\,dy = \iint_D \Big(\frac{\partial Q}{\partial x} - \frac{\partial P}{\partial y}\Big)\,dA \qquad (C \text{ anticlockwise}) \]
In code: F = (−y³ + sin x, x³ + xy), with curl 3x² + y + 3y²; both sides over the ellipse with semi-axes 2 and 1, the cardioid r = 1 + cos θ, and the square [0, 1]², whose boundary is four straight segments.
:::

Predict before running: if the boundary of the ellipse is traversed clockwise instead, what happens to the line integral?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate

P = lambda x, y: -y ** 3 + math.sin(x)
Q = lambda x, y: x ** 3 + x * y
curl = lambda x, y: 3 * x * x + y + 3 * y * y
def line(r, dr, a, b):
    return integrate.quad(lambda t: P(*r(t)) * dr(t)[0] + Q(*r(t)) * dr(t)[1], a, b, limit=200)[0]
ell = (lambda t: (2 * math.cos(t), math.sin(t)), lambda t: (-2 * math.sin(t), math.cos(t)))
ell_area = integrate.dblquad(lambda r, t: curl(2 * r * math.cos(t), r * math.sin(t)) * 2 * r, 0, 2 * math.pi, 0, 1)[0]
car_r = lambda t: 1 + math.cos(t)
car = (lambda t: (car_r(t) * math.cos(t), car_r(t) * math.sin(t)),
       lambda t: (-math.sin(t) * math.cos(t) - car_r(t) * math.sin(t), -math.sin(t) ** 2 + car_r(t) * math.cos(t)))
car_area = integrate.dblquad(lambda r, t: curl(r * math.cos(t), r * math.sin(t)) * r, 0, 2 * math.pi, 0, car_r)[0]
sq_sides = [((lambda t: (t, 0.0)), (lambda t: (1.0, 0.0))), ((lambda t: (1.0, t)), (lambda t: (0.0, 1.0))),
            ((lambda t: (1 - t, 1.0)), (lambda t: (-1.0, 0.0))), ((lambda t: (0.0, 1 - t)), (lambda t: (0.0, -1.0)))]
sq_line = sum(line(r, dr, 0, 1) for r, dr in sq_sides)
sq_area = integrate.dblquad(lambda y, x: curl(x, y), 0, 1, 0, 1)[0]
rows = [{"region": "ellipse 2 x 1", "line integral": line(*ell, 0, 2 * math.pi), "double integral of curl": ell_area},
        {"region": "ellipse, clockwise", "line integral": line(*ell, 2 * math.pi, 0), "double integral of curl": ell_area},
        {"region": "cardioid", "line integral": line(*car, 0, 2 * math.pi), "double integral of curl": car_area},
        {"region": "unit square", "line integral": sq_line, "double integral of curl": sq_area}]
print(pd.DataFrame(rows).round(8).to_string(index=False))
```

```output
            region  line integral  double integral of curl
     ellipse 2 x 1      23.561945                23.561945
ellipse, clockwise     -23.561945                23.561945
          cardioid      20.616702                20.616702
       unit square       2.500000                 2.500000
```

The line integral around the boundary equals the double integral of the curl for all three regions, to the accuracy of the numerical integration: about 23.56 for the ellipse, 20.62 for the cardioid and 2.5 for the square. The sin x term in P contributes nothing to either side, since it has no y-dependence and its line integral around a closed curve is zero. Traversed clockwise, the ellipse's line integral changes sign: Green's theorem requires the boundary to be oriented with the region on the left.

## 2. Area from the boundary

Any field with ∂Q/∂x − ∂P/∂y = 1 turns Green's theorem into an area formula: area = ∮ x dy = −∮ y dx = ½∮ (x dy − y dx). For a polygon with vertices (x_i, y_i), the last integral along each straight edge is exactly ½(x_i y_{i+1} − x_{i+1} y_i), and summing gives the **shoelace formula**. It works for any simple polygon, convex or not, and gives a negative value when the vertices run clockwise.

A **planimeter** is a mechanical instrument that does this physically: you trace the outline of a shape on a map with its pointer, and a measuring wheel, which only rolls when the arm moves perpendicular to itself, records ∮ x dy. Surveyors and doctors used planimeters to measure land plots and heart-chamber areas from drawings before computers.

::: math
\[ \text{Area} = \tfrac12\oint_C (x\,dy - y\,dx); \qquad \text{polygon: } \text{Area} = \tfrac12\sum_{i}(x_i y_{i+1} - x_{i+1}y_i) \]
In code: the shoelace area of a five-pointed star with outer radius 1 and inner radius 0.4 (10 vertices), against the area computed from its triangles; the area of polygons inscribed in the cardioid with 10, 100 and 1,000 vertices, against the exact 3π/2; and the sign for a clockwise listing.
:::

Predict before running: how many vertices does the inscribed polygon need for its area to be within 0.1% of the cardioid's?

```python type
def shoelace(V):
    x, y = V[:, 0], V[:, 1]
    return 0.5 * np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)
ang = np.pi / 2 + np.arange(10) * np.pi / 5
rad = np.where(np.arange(10) % 2 == 0, 1.0, 0.4)
star = np.column_stack([rad * np.cos(ang), rad * np.sin(ang)])
tri = 10 * 0.5 * 1.0 * 0.4 * math.sin(math.pi / 5)
print(f"star: shoelace {shoelace(star):.10f}, ten triangles from the centre {tri:.10f}, clockwise listing {shoelace(star[::-1]):.10f}")
for n in (10, 100, 1000):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False)
    rr = 1 + np.cos(t)
    A = shoelace(np.column_stack([rr * np.cos(t), rr * np.sin(t)]))
    print(f"cardioid polygon with {n:4d} vertices: area {A:.8f}, exact 3 pi / 2 = {1.5 * math.pi:.8f}, relative error {abs(A - 1.5 * math.pi) / (1.5 * math.pi):.1e}")
```

```output
star: shoelace 1.1755705046, ten triangles from the centre 1.1755705046, clockwise listing -1.1755705046
cardioid polygon with   10 vertices: area 4.12774691, exact 3 pi / 2 = 4.71238898, relative error 1.2e-01
cardioid polygon with  100 vertices: area 4.70619140, exact 3 pi / 2 = 4.71238898, relative error 1.3e-03
cardioid polygon with 1000 vertices: area 4.71232697, exact 3 pi / 2 = 4.71238898, relative error 1.3e-05
```

The shoelace formula gives the star's area, about 1.1756, exactly matching the sum of ten triangles from the centre, and minus that when the vertices are listed clockwise: the sign records orientation, which is how graphics software tells whether a polygon faces towards or away from the viewer. Polygons inscribed in the cardioid converge to 3π/2, with the error falling by about a factor of 100 each time the number of vertices grows by a factor of 10, the 1/n² rate of inscribed polygons. One hundred vertices give the area to within 0.13%, so a little over a hundred are needed for 0.1%, and a thousand give 0.0013%.

::: challenge The shoelace formula [easy]
Write `polygon_area(V)` returning the signed area of the polygon whose vertices are the rows of V, in order (positive when anticlockwise).
```python starter
def polygon_area(V):
    V = np.asarray(V, float)
    x, y = V[:, 0], V[:, 1]
    return float(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y))
```
```python solution
def polygon_area(V):
    V = np.asarray(V, float)
    x, y = V[:, 0], V[:, 1]
    return float(0.5 * np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y))
```
```python test
assert abs(polygon_area([[0, 0], [4, 0], [4, 3], [0, 3]]) - 12.0) < 1e-12, "A 4 by 3 rectangle."
assert abs(polygon_area([[0, 0], [0, 3], [4, 3], [4, 0]]) + 12.0) < 1e-12, "Clockwise gives a negative area."
assert abs(polygon_area([[0, 0], [2, 0], [2, 2], [1, 1], [0, 2]]) - 3.0) < 1e-12, "A non-convex polygon (square with a notch)."
"SUCCESS: You computed a polygon's area from its outline."
```
Hint: Green's theorem gives ½∮(x dy − y dx); the sum over edges needs that factor ½.
:::

## 3. The flux form

Applying Green's theorem to the field (−Q, P) instead of (P, Q) gives the **flux form**: the outward flux of F across a closed curve equals the integral of its divergence inside, ∮_C F · n ds = ∬_D (∂P/∂x + ∂Q/∂y) dA, with n the outward normal. For the anticlockwise boundary, n ds = (y′, −x′) dt, the right-hand side of the direction of travel. This is the planar case of the divergence theorem: what flows out of a region equals what is produced inside.

::: math
\[ \oint_C \mathbf F\cdot\mathbf n\,ds = \oint_C (P\,dy - Q\,dx) = \iint_D \Big(\frac{\partial P}{\partial x} + \frac{\partial Q}{\partial y}\Big)\,dA \]
In code: F = (x² + y, xy − y²) with divergence 2x + x − 2y = 3x − 2y; outward flux across the circle of radius 1.5 centred at (1, 0.5) against the double integral of the divergence; then the same for the rotation field (−y, x), which has zero divergence.
:::

Predict before running: the divergence 3x − 2y at the circle's centre (1, 0.5) is 2. Since divergence is linear, what should the total flux be?

```python type
cx, cy, R = 1.0, 0.5, 1.5
circ = lambda t: (cx + R * math.cos(t), cy + R * math.sin(t))
dcirc = lambda t: (-R * math.sin(t), R * math.cos(t))
def out_flux(Pf, Qf):
    return integrate.quad(lambda t: Pf(*circ(t)) * dcirc(t)[1] - Qf(*circ(t)) * dcirc(t)[0], 0, 2 * math.pi)[0]
def div_integral(div):
    return integrate.dblquad(lambda r, t: div(cx + r * math.cos(t), cy + r * math.sin(t)) * r, 0, 2 * math.pi, 0, R)[0]
P2, Q2 = (lambda x, y: x * x + y), (lambda x, y: x * y - y * y)
print(f"F = (x^2 + y, xy - y^2): outward flux {out_flux(P2, Q2):.8f}, integral of divergence {div_integral(lambda x, y: 3 * x - 2 * y):.8f}, 2 x area = {2 * math.pi * R * R:.8f}")
print(f"F = (-y, x): outward flux {out_flux(lambda x, y: -y, lambda x, y: x):.2e}, integral of divergence 0")
```

```output
F = (x^2 + y, xy - y^2): outward flux 14.13716694, integral of divergence 14.13716694, 2 x area = 14.13716694
F = (-y, x): outward flux 1.74e-16, integral of divergence 0
```

The outward flux of (x² + y, xy − y²) across the circle equals the integral of its divergence, 4.5π ≈ 14.14. Because the divergence 3x − 2y is a linear function, its average over a disc is its value at the centre, 2, so the integral is simply 2 times the area 2.25π. The rotation field carries no net flux across any closed curve: whatever crosses into the circle on one side crosses out on the other, and its divergence is zero everywhere.

## 4. Holes and singularities

Green's theorem applies to regions with holes, provided the whole boundary is included with the correct orientation: the outer curve anticlockwise and each inner curve clockwise, so that the region is always on the left. For the vortex field (−y, x)/(x² + y²), whose curl is zero everywhere except the origin, the theorem applied to the region between any loop around the origin and a small circle around the origin says that the two circulations are equal. Every loop that winds once around the origin therefore has circulation 2π, the value for the small circle, without any calculation along the loop itself.

But applying the theorem to a disc containing the origin gives the wrong answer: the double integral of the curl is zero (the curl is zero at every point where it is defined), while the circulation is 2π. Green's theorem requires the field to be smooth throughout the region, and the vortex field is not defined at the origin.

::: math
\[ \oint_{C_{\text{outer}}}\mathbf F\cdot d\mathbf r - \oint_{C_{\text{inner}}}\mathbf F\cdot d\mathbf r = \iint_{D}\operatorname{curl}\mathbf F\,dA \qquad (\text{both curves anticlockwise}) \]
In code: the vortex field's circulation around a square of side 4, an off-centre ellipse and a star-shaped curve r = 1 + 0.5 cos 5θ, all enclosing the origin, and around a circle not enclosing it; the double integral of its curl over a disc around the origin, excluding a tiny disc; then the smooth field (−y, x)/(1 + x² + y²) on the same curves, comparing each circulation with the double integral of its curl.
:::

Predict before running: what is the vortex field's circulation around the square of side 4 centred at the origin?

```python type
vortex = lambda x, y: (-y / (x * x + y * y), x / (x * x + y * y))
def circulation(Ff, r, dr, a=0.0, b=2 * math.pi):
    return integrate.quad(lambda t: Ff(*r(t))[0] * dr(t)[0] + Ff(*r(t))[1] * dr(t)[1], a, b, limit=400)[0]
def square_circ(Ff, s):
    pts = [(-s, -s), (s, -s), (s, s), (-s, s), (-s, -s)]
    tot = 0.0
    for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
        tot += integrate.quad(lambda t: Ff(x0 + t * (x1 - x0), y0 + t * (y1 - y0))[0] * (x1 - x0) + Ff(x0 + t * (x1 - x0), y0 + t * (y1 - y0))[1] * (y1 - y0), 0, 1)[0]
    return tot
star_r = lambda t: 1 + 0.5 * math.cos(5 * t)
star_c = (lambda t: (star_r(t) * math.cos(t), star_r(t) * math.sin(t)),
          lambda t: (-2.5 * math.sin(5 * t) * math.cos(t) - star_r(t) * math.sin(t), -2.5 * math.sin(5 * t) * math.sin(t) + star_r(t) * math.cos(t)))
ell_c = (lambda t: (0.5 + 2 * math.cos(t), 0.3 + math.sin(t)), lambda t: (-2 * math.sin(t), math.cos(t)))
far_c = (lambda t: (3 + math.cos(t), math.sin(t)), lambda t: (-math.sin(t), math.cos(t)))
print(f"vortex: square {square_circ(vortex, 2):.8f}, off-centre ellipse {circulation(vortex, *ell_c):.8f}, star {circulation(vortex, *star_c):.8f}, circle not around 0 {circulation(vortex, *far_c):.2e}; 2 pi = {2 * math.pi:.8f}")
print("vortex: double integral of the curl over the punctured disc = 0 (curl is 0 at every point except the origin)")
smooth = lambda x, y: (-y / (1 + x * x + y * y), x / (1 + x * x + y * y))
smooth_curl = lambda x, y: 2 / (1 + x * x + y * y) ** 2
star_area_curl = integrate.dblquad(lambda r, t: smooth_curl(r * math.cos(t), r * math.sin(t)) * r, 0, 2 * math.pi, 0, star_r)[0]
sq_curl = integrate.dblquad(lambda y, x: smooth_curl(x, y), -2, 2, -2, 2)[0]
print(f"smooth field: square circulation {square_circ(smooth, 2):.8f} vs curl integral {sq_curl:.8f}; star {circulation(smooth, *star_c):.8f} vs {star_area_curl:.8f}")
```

```output
vortex: square 6.28318531, off-centre ellipse 6.28318531, star 6.28318531, circle not around 0 -1.67e-16; 2 pi = 6.28318531
vortex: double integral of the curl over the punctured disc = 0 (curl is 0 at every point except the origin)
smooth field: square circulation 5.22150606 vs curl integral 5.22150606; star 2.96533802 vs 2.96533802
```

The vortex field's circulation is 2π around the square, the off-centre ellipse and the five-lobed star, and zero around the circle that does not enclose the origin. Each of the three enclosing curves can be shrunk to a small circle around the origin through a region where the curl is zero, so Green's theorem on the region between them forces equal circulations. The double integral of the curl over a disc around the origin is zero, not 2π, because the field is not defined at the origin; all of its curl is concentrated there. The smooth field (−y, x)/(1 + r²), which is defined everywhere, obeys Green's theorem on every curve, with circulation and double integral of its curl in agreement.

## 5. A beam's cross-section from its outline

Engineers describe a beam's cross-section by its area A (how much steel), its centroid (where the bending axis passes) and its second moment of area I = ∬ (y − ȳ)² dA, which sets how stiffly it resists bending: a beam's deflection under a load is inversely proportional to I. All three are double integrals over the cross-section, and Green's theorem turns each into a sum over the edges of its outline, exactly as the shoelace formula does for area. CAD software uses these edge formulas because outlines, not interiors, are what it stores.

An I-beam puts most of its steel in two flanges far from the centroid, where it contributes y² most, connected by a thin web. The demo compares its stiffness with a solid square bar and a solid rectangle of the same height, each using the same amount of steel.

::: math
\[ A = \tfrac12\sum c_i,\quad \bar y = \frac{1}{6A}\sum (y_i + y_{i+1})\,c_i,\quad I_{x} = \frac{1}{12}\sum (y_i^2 + y_iy_{i+1} + y_{i+1}^2)\,c_i,\quad c_i = x_iy_{i+1} - x_{i+1}y_i; \qquad I_{\bar x} = I_x - A\bar y^2 \]
In code: an I-beam 300 mm high with flanges 200 mm × 20 mm and a web 10 mm thick, as a 12-vertex outline; its area, centroid and second moment from Green's edge formulas, checked against a fine pixel grid; then the second moments of a square and of a 300 mm-high rectangle with the same area.
:::

Predict before running: is the I-beam stiffer than the solid square of equal area by a factor of about 2, 10 or 50?

```python type
def section(V):
    x, y = V[:, 0], V[:, 1]
    x1, y1 = np.roll(x, -1), np.roll(y, -1)
    c = x * y1 - x1 * y
    A = 0.5 * c.sum()
    ybar = ((y + y1) * c).sum() / (6 * A)
    Ix = ((y * y + y * y1 + y1 * y1) * c).sum() / 12
    return A, ybar, Ix - A * ybar ** 2
b, tf, h, tw = 0.200, 0.020, 0.300, 0.010
ibeam = np.array([[-b / 2, 0], [b / 2, 0], [b / 2, tf], [tw / 2, tf], [tw / 2, h - tf], [b / 2, h - tf],
                  [b / 2, h], [-b / 2, h], [-b / 2, h - tf], [-tw / 2, h - tf], [-tw / 2, tf], [-b / 2, tf]])
A, ybar, I = section(ibeam)
px = 0.0005
gx, gy = np.meshgrid(np.arange(-b / 2 + px / 2, b / 2, px), np.arange(px / 2, h, px))
inside = (gy < tf) | (gy > h - tf) | (np.abs(gx) < tw / 2)
A_px = inside.sum() * px * px
yb_px = gy[inside].mean()
I_px = np.sum((gy[inside] - yb_px) ** 2) * px * px
print(f"I-beam: area {A * 1e4:.2f} cm^2 (pixels {A_px * 1e4:.2f}), centroid height {ybar * 1000:.1f} mm (pixels {yb_px * 1000:.1f}), I = {I * 1e8:.0f} cm^4 (pixels {I_px * 1e8:.0f})")
side = math.sqrt(A)
I_sq = side ** 4 / 12
w_rect = A / h
I_rect = w_rect * h ** 3 / 12
print(f"solid square {side * 1000:.1f} mm: I = {I_sq * 1e8:.0f} cm^4; I-beam is {I / I_sq:.1f} times stiffer")
print(f"solid rectangle {w_rect * 1000:.1f} mm x 300 mm: I = {I_rect * 1e8:.0f} cm^4; I-beam is {I / I_rect:.1f} times stiffer")
```

```output
I-beam: area 106.00 cm^2 (pixels 106.00), centroid height 150.0 mm (pixels 150.0), I = 17171 cm^4 (pixels 17171)
solid square 103.0 mm: I = 936 cm^4; I-beam is 18.3 times stiffer
solid rectangle 35.3 mm x 300 mm: I = 7950 cm^4; I-beam is 2.2 times stiffer
```

Green's edge formulas give the I-beam's area, centroid (150 mm, half-way up, by symmetry) and second moment, and a grid of about 240,000 tiny squares agrees. With the same amount of steel, the I-beam is about 18 times stiffer than a solid square bar 103 mm on a side, and still about 2.2 times stiffer than a solid rectangle of the same 300 mm height, a strip only 35 mm wide. The flanges put steel where (y − ȳ)² is largest, which is why I-beams frame buildings and bridges. Twelve corner coordinates and three sums replace a double integral over an awkward shape.

::: challenge The centroid of a polygon [medium]
Write `centroid(V)` returning the centroid (x̄, ȳ) of the polygon with vertices V (anticlockwise) from Green's edge formulas: x̄ = Σ (x_i + x_{i+1}) c_i/(6A), ȳ = Σ (y_i + y_{i+1}) c_i/(6A), with c_i = x_i y_{i+1} − x_{i+1} y_i and A = ½ Σ c_i.
```python starter
def centroid(V):
    V = np.asarray(V, float)
    return float(V[:, 0].mean()), float(V[:, 1].mean())
```
```python solution
def centroid(V):
    V = np.asarray(V, float)
    x, y = V[:, 0], V[:, 1]
    x1, y1 = np.roll(x, -1), np.roll(y, -1)
    c = x * y1 - x1 * y
    A = 0.5 * c.sum()
    return float(((x + x1) * c).sum() / (6 * A)), float(((y + y1) * c).sum() / (6 * A))
```
```python test
assert np.allclose(centroid([[0, 0], [4, 0], [4, 2], [0, 2]]), (2, 1)), "Rectangle: the centre."
assert np.allclose(centroid([[0, 0], [3, 0], [0, 3]]), (1, 1)), "Triangle: the average of the corners."
_L = [[0, 0], [2, 0], [2, 0.5], [0.5, 0.5], [0.5, 2], [0, 2], [0, 1.5], [0, 1]]
assert np.allclose(centroid(_L), ((1 * 1 + 0.75 * 0.25) / 1.75, (1 * 0.25 + 0.75 * 1.25) / 1.75)), "An L shape with extra vertices on one edge."
"SUCCESS: You found a polygon's centroid from its outline."
```
Hint: Averaging the vertices is right for a triangle but not in general: extra vertices along one edge pull the vertex average without changing the shape.
:::

## Reference: Green's theorem

- Circulation form: ∮_C P dx + Q dy = ∬_D (Q_x − P_y) dA, boundary anticlockwise (region on the left).
- Flux form: ∮_C (P dy − Q dx) = ∬_D (P_x + Q_y) dA.
- Area = ½∮(x dy − y dx); shoelace formula; planimeters.
- Regions with holes: inner boundaries clockwise; the vortex has circulation 2π around every loop enclosing the origin; the theorem fails if the field is singular inside.
- Polygon properties from edges: A, centroid, second moment I; I-beams are many times stiffer than solid bars of equal area.

As a transfer task, compute the area enclosed by the astroid x^{2/3} + y^{2/3} = 1 using the parametrisation x = cos³ t, y = sin³ t and Green's area formula, and check with a fine polygon. Then compute the second moment of a hollow circular tube from its two boundary circles and compare its stiffness with a solid bar of equal area. The next lesson extends Green's theorem to three dimensions in two ways: the divergence and Stokes theorems.
