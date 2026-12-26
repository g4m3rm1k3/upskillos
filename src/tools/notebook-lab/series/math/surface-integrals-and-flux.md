# Surface integrals and flux

A **surface integral** adds up a quantity over a curved surface, the way a line integral adds one up along a curve. With a scalar function it gives the area of a surface, the mass of a thin shell or the average temperature over the Earth's surface. With a vector field it gives the **flux**, the amount of the field passing through the surface: litres of water per second through a net, rain falling on a person, or the electric field lines leaving a charge.

The tool is a parametrisation r(u, v) of the surface. A small rectangle du × dv in the parameter plane maps to a small, nearly flat parallelogram on the surface with sides r_u du and r_v dv. Its area is |r_u × r_v| du dv, and the cross product r_u × r_v is perpendicular to the surface, so it supplies both the area element and the normal direction needed for flux.

This lesson computes areas of spheres, tori and ellipsoids, finds centres of mass of shells, measures the electric flux out of spheres and cubes around a charge, settles whether to walk or run in the rain, and shows a surprising way that triangulating a surface can get its area badly wrong.

Prerequisites: [line integrals and work](#/notebook-lab?lesson=math-line-integrals), [polar, cylindrical and spherical coordinates](#/notebook-lab?lesson=math-change-of-variables) and [the cross product](#/notebook-lab?lesson=math-the-cross-product). Run the demos in order: the first one imports the libraries the rest use.

## 1. Area from a parametrisation

The area of a surface is ∬ |r_u × r_v| du dv over the parameter region. For a sphere of radius R with r(φ, θ) = R(sin φ cos θ, sin φ sin θ, cos φ), the cross product has length R² sin φ, the same factor that appears in spherical volume integrals. For a graph z = f(x, y) the formula becomes ∬ √(1 + f_x² + f_y²) dx dy, which shows that a steep surface has more area than its shadow.

The area of an ellipsoid has no elementary formula; the approximation 4π((a^p b^p + a^p c^p + b^p c^p)/3)^{1/p} with p ≈ 1.6075, due to Knud Thomsen, is accurate to about 1%.

::: math
\[ \text{Area} = \iint_D \lVert\mathbf r_u\times\mathbf r_v\rVert\,du\,dv; \qquad \text{graph: } \iint\sqrt{1 + f_x^2 + f_y^2}\,dx\,dy; \qquad \text{sphere: } \lVert\mathbf r_\varphi\times\mathbf r_\theta\rVert = R^2\sin\varphi \]
In code: a general function that computes |r_u × r_v| by finite differences and integrates it with dblquad; apply it to a sphere of radius 2, a torus with radii 3 and 1, the paraboloid z = x² + y² over the unit disc and an ellipsoid with semi-axes 3, 2, 1; compare with exact values and Thomsen's approximation.
:::

Predict before running: is the area of the paraboloid over the unit disc closer to π ≈ 3.14 (its shadow) or to twice that?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate

def param_area(r, u0, u1, v0, v1, h=1e-6):
    def dA(v, u):
        ru = (np.array(r(u + h, v)) - np.array(r(u - h, v))) / (2 * h)
        rv = (np.array(r(u, v + h)) - np.array(r(u, v - h))) / (2 * h)
        return np.linalg.norm(np.cross(ru, rv))
    return integrate.dblquad(dA, u0, u1, v0, v1, epsabs=1e-9)[0]
sphere = lambda R: (lambda p, t: (R * math.sin(p) * math.cos(t), R * math.sin(p) * math.sin(t), R * math.cos(p)))
torus = lambda u, v: ((3 + math.cos(v)) * math.cos(u), (3 + math.cos(v)) * math.sin(u), math.sin(v))
parab = lambda rr, t: (rr * math.cos(t), rr * math.sin(t), rr * rr)
ellip = lambda p, t: (3 * math.sin(p) * math.cos(t), 2 * math.sin(p) * math.sin(t), math.cos(p))
pT = 1.6075
thomsen = 4 * math.pi * (((3 * 2) ** pT + (3 * 1) ** pT + (2 * 1) ** pT) / 3) ** (1 / pT)
rows = [
    {"surface": "sphere R = 2", "area": param_area(sphere(2), 0, math.pi, 0, 2 * math.pi), "reference": 16 * math.pi},
    {"surface": "torus R = 3, r = 1", "area": param_area(torus, 0, 2 * math.pi, 0, 2 * math.pi), "reference": 4 * math.pi ** 2 * 3},
    {"surface": "paraboloid over unit disc", "area": param_area(parab, 0, 1, 0, 2 * math.pi), "reference": math.pi / 6 * (5 * math.sqrt(5) - 1)},
    {"surface": "ellipsoid 3, 2, 1", "area": param_area(ellip, 0, math.pi, 0, 2 * math.pi), "reference": thomsen},
]
df = pd.DataFrame(rows)
df["relative difference"] = ((df["area"] - df["reference"]) / df["reference"]).map(lambda x: f"{x:.1e}")
print(df.round(6).to_string(index=False))
```

```output
                  surface       area  reference relative difference
             sphere R = 2  50.265482  50.265482             1.0e-10
       torus R = 3, r = 1 118.435253 118.435253             1.6e-10
paraboloid over unit disc   5.330414   5.330414             1.0e-10
        ellipsoid 3, 2, 1  48.882146  48.971933            -1.8e-03
```

The sphere's area is 16π = 4πR², and the torus's is 4π² × 3 × 1, the circumference of its tube times the length of the circle its centre travels (Pappus's theorem). The paraboloid has area π(5√5 − 1)/6 ≈ 5.33, about 1.7 times its flat shadow, because it steepens towards its rim. For the ellipsoid, where no exact formula exists, Thomsen's approximation is within a fraction of a percent of the numerical integral. The single general function handled all four, because the area element |r_u × r_v| works for any parametrisation.

## 2. Shells: mass, bands and centres of mass

A scalar surface integral ∬_S f dS = ∬ f(r(u, v)) |r_u × r_v| du dv weights each piece of surface by its area. With f a mass per unit area it gives the mass of a shell; with f = z divided by the area it gives the height of the centre of mass. Two classical results come out of the sphere's area element. Archimedes' hat-box theorem: the area of the band of a sphere between two horizontal planes depends only on the distance between the planes, 2πR(b − a), not on where the band is. And the centre of mass of a hemispherical shell is at height R/2, higher than the solid hemisphere's 3R/8, because a shell has relatively more of its mass near the rim.

::: math
\[ \iint_S f\,dS = \iint_D f(\mathbf r(u, v))\,\lVert\mathbf r_u\times\mathbf r_v\rVert\,du\,dv; \qquad \text{band area } 2\pi R(b - a); \qquad \bar z_{\text{shell}} = \tfrac{R}{2},\ \bar z_{\text{solid}} = \tfrac{3R}{8} \]
In code: areas of bands of the unit sphere of height 0.2 at different heights; the centre of mass of a hemispherical shell and of a solid hemisphere of radius 1; the mass of a spherical shell of radius 1 whose density is 1 + z².
:::

Predict before running: is the band of the unit sphere between z = 0.8 and z = 1.0 (near the pole) larger, smaller or the same as the band between z = 0 and z = 0.2 (at the equator)?

```python type
band = lambda a, b: integrate.dblquad(lambda t, p: math.sin(p), math.acos(b), math.acos(a), 0, 2 * math.pi)[0]
for a in (0.0, 0.4, 0.8):
    print(f"band {a:.1f} <= z <= {a + 0.2:.1f}: area {band(a, a + 0.2):.6f} (2 pi R h = {2 * math.pi * 0.2:.6f})")
shell_z = integrate.dblquad(lambda t, p: math.cos(p) * math.sin(p), 0, math.pi / 2, 0, 2 * math.pi)[0]
shell_A = integrate.dblquad(lambda t, p: math.sin(p), 0, math.pi / 2, 0, 2 * math.pi)[0]
solid_z = integrate.tplquad(lambda rho, p, t: rho * math.cos(p) * rho ** 2 * math.sin(p), 0, 2 * math.pi, 0, math.pi / 2, 0, 1)[0]
solid_V = 2 * math.pi / 3
print(f"hemispherical shell: area {shell_A:.6f}, centre of mass height {shell_z / shell_A:.6f}")
print(f"solid hemisphere: volume {solid_V:.6f}, centre of mass height {solid_z / solid_V:.6f} (3/8 = 0.375)")
M = integrate.dblquad(lambda t, p: (1 + math.cos(p) ** 2) * math.sin(p), 0, math.pi, 0, 2 * math.pi)[0]
print(f"shell with density 1 + z^2: mass {M:.6f} (exact 4 pi + 4 pi / 3 = {4 * math.pi * 4 / 3:.6f})")
```

```output
band 0.0 <= z <= 0.2: area 1.256637 (2 pi R h = 1.256637)
band 0.4 <= z <= 0.6: area 1.256637 (2 pi R h = 1.256637)
band 0.8 <= z <= 1.0: area 1.256637 (2 pi R h = 1.256637)
hemispherical shell: area 6.283185, centre of mass height 0.500000
solid hemisphere: volume 2.094395, centre of mass height 0.375000 (3/8 = 0.375)
shell with density 1 + z^2: mass 16.755161 (exact 4 pi + 4 pi / 3 = 16.755161)
```

All three bands of height 0.2 have the same area, 0.4π ≈ 1.257: near the pole the sphere is more tilted, so each unit of height carries more slanted surface, exactly compensating for the smaller circumference. This is the reason the correct way to sample uniform points on a sphere, in the earlier lesson on coordinates, was to choose z uniformly. The shell's centre of mass is at height 1/2 and the solid's at 3/8. The shell with density 1 + z² has mass 16π/3: the average of z² over a sphere is 1/3, by symmetry between x², y² and z², whose sum is 1.

## 3. Flux through a surface

The flux of F through an oriented surface S is ∬_S F · n dS, the component of the field perpendicular to the surface added up over its area. With the parametrisation, n dS = (r_u × r_v) du dv, so the flux is ∬ F(r(u, v)) · (r_u × r_v) du dv, and the order of u and v picks the orientation; for a closed surface the convention is the outward normal.

The electric field of a point charge q at the origin is E = q r/(4πε₀|r|³). Its flux through a sphere of any radius centred on the charge is q/ε₀: the field weakens as 1/r², but the area grows as r², exactly cancelling. That suggests the flux through *any* closed surface around the charge is the same, and zero for a charge outside, which is Gauss's law. The demo uses units with q/(4πε₀) = 1, so the expected flux is 4π.

::: math
\[ \iint_S\mathbf F\cdot\mathbf n\,dS = \iint_D \mathbf F(\mathbf r(u, v))\cdot(\mathbf r_u\times\mathbf r_v)\,du\,dv; \qquad \mathbf E = \frac{\mathbf r - \mathbf r_0}{\lVert\mathbf r - \mathbf r_0\rVert^3}:\ \text{flux out of a closed surface} = 4\pi \text{ (charge inside) or } 0 \]
In code: the flux of the point-charge field out of spheres of radius 0.5, 1 and 3; out of the cube [−1, 1]³ face by face, with the charge at the centre, off-centre at (0.5, 0.3, −0.2), and outside at (2, 0, 0).
:::

Predict before running: with the charge off-centre in the cube, will the face nearest to it carry more or less than one sixth of the flux?

```python type
def E(x, y, z, q0):
    d = np.array([x - q0[0], y - q0[1], z - q0[2]])
    return d / np.linalg.norm(d) ** 3
for R in (0.5, 1.0, 3.0):
    def integrand(t, p):
        r = R * np.array([math.sin(p) * math.cos(t), math.sin(p) * math.sin(t), math.cos(p)])
        n_dS = r / R * R * R * math.sin(p)
        return E(*r, (0, 0, 0)) @ n_dS
    print(f"sphere radius {R}: flux {integrate.dblquad(integrand, 0, math.pi, 0, 2 * math.pi)[0]:.8f} (4 pi = {4 * math.pi:.8f})")
def cube_flux(q0):
    faces = []
    for axis in range(3):
        for sign in (1, -1):
            def f(b, a):
                p = [0.0, 0.0, 0.0]
                others = [i for i in range(3) if i != axis]
                p[axis], p[others[0]], p[others[1]] = sign, a, b
                return sign * E(*p, q0)[axis]
            faces.append(integrate.dblquad(f, -1, 1, -1, 1, epsabs=1e-10)[0])
    return faces
for q0 in ((0, 0, 0), (0.5, 0.3, -0.2), (2.0, 0.0, 0.0)):
    fc = cube_flux(q0)
    print(f"charge at {q0}: faces (+x, -x, +y, -y, +z, -z) = {np.round(fc, 4)}, total {sum(fc):.6f}")
```

```output
sphere radius 0.5: flux 12.56637061 (4 pi = 12.56637061)
sphere radius 1.0: flux 12.56637061 (4 pi = 12.56637061)
sphere radius 3.0: flux 12.56637061 (4 pi = 12.56637061)
charge at (0, 0, 0): faces (+x, -x, +y, -y, +z, -z) = [2.0944 2.0944 2.0944 2.0944 2.0944 2.0944], total 12.566371
charge at (0.5, 0.3, -0.2): faces (+x, -x, +y, -y, +z, -z) = [3.5629 1.2025 2.6282 1.3806 1.4971 2.2951], total 12.566371
charge at (2.0, 0.0, 0.0): faces (+x, -x, +y, -y, +z, -z) = [-2.0944  0.4007  0.4234  0.4234  0.4234  0.4234], total 0.000000
```

The flux out of every sphere is 4π, whatever its radius. For the cube with the charge at its centre, each face carries exactly one sixth of 4π, about 2.094. With the charge moved off-centre, the face at x = +1, nearest to it, carries 3.56 and the far face only 1.20, but the total is still 4π. With the charge outside the cube, field lines enter through one side and leave through the others, and the total is zero, with the face nearest the charge carrying a large negative (inward) flux. The total flux out of a closed surface counts the charge inside it and ignores everything else, a fact the divergence theorem will explain.

::: challenge Flux through a parametrised surface [medium]
Write `flux(F, r, ru, rv, u0, u1, v0, v1, n)` returning the flux ∬ F(r) · (r_u × r_v) du dv by the midpoint rule with n × n cells, where F, r, ru and rv take scalars and return length-3 NumPy arrays (`ru(u, v)` and `rv(u, v)` are the partial derivatives).
```python starter
def flux(F, r, ru, rv, u0, u1, v0, v1, n):
    du, dv = (u1 - u0) / n, (v1 - v0) / n
    total = 0.0
    for i in range(n):
        for j in range(n):
            u, v = u0 + (i + 0.5) * du, v0 + (j + 0.5) * dv
            total += np.linalg.norm(F(*r(u, v))) * np.linalg.norm(np.cross(ru(u, v), rv(u, v)))
    return total * du * dv
```
```python solution
def flux(F, r, ru, rv, u0, u1, v0, v1, n):
    du, dv = (u1 - u0) / n, (v1 - v0) / n
    total = 0.0
    for i in range(n):
        for j in range(n):
            u, v = u0 + (i + 0.5) * du, v0 + (j + 0.5) * dv
            total += F(*r(u, v)) @ np.cross(ru(u, v), rv(u, v))
    return total * du * dv
```
```python test
_r = lambda u, v: np.array([u, v, 0.0]); _ru = lambda u, v: np.array([1.0, 0, 0]); _rv = lambda u, v: np.array([0, 1.0, 0])
assert abs(flux(lambda x, y, z: np.array([0, 0, 3.0]), _r, _ru, _rv, 0, 2, 0, 1, 4) - 6.0) < 1e-12, "Uniform upward field through a 2 by 1 square."
assert abs(flux(lambda x, y, z: np.array([0, 0, -3.0]), _r, _ru, _rv, 0, 2, 0, 1, 4) + 6.0) < 1e-12, "A downward field gives negative flux."
assert abs(flux(lambda x, y, z: np.array([5.0, 0, 0]), _r, _ru, _rv, 0, 2, 0, 1, 4)) < 1e-12, "A field along the surface gives no flux."
_s = lambda p, t: np.array([np.sin(p) * np.cos(t), np.sin(p) * np.sin(t), np.cos(p)])
_sp = lambda p, t: np.array([np.cos(p) * np.cos(t), np.cos(p) * np.sin(t), -np.sin(p)])
_st = lambda p, t: np.array([-np.sin(p) * np.sin(t), np.sin(p) * np.cos(t), 0.0])
assert abs(flux(lambda x, y, z: np.array([x, y, z]), _s, _sp, _st, 0, np.pi, 0, 2 * np.pi, 60) - 4 * np.pi) < 1e-2, "Radial field out of the unit sphere."
"SUCCESS: You computed a flux."
```
Hint: Flux uses the dot product of F with the normal vector r_u × r_v, which keeps the sign and drops the part of F that runs along the surface.
:::

## 4. Walk or run in the rain?

Rain is a field: falling drops with velocity w = (0, 0, −8) m/s and a certain amount of water per cubic metre. Relative to a person moving with velocity v, the rain moves with velocity w − v, and the water hitting a face per second is the flux of (w − v) through it, counted only where the rain moves into the face. Over a trip of length D taken at speed s, the time is D/s, so the total water is a flux times a time.

For a person modelled as a box (height 1.8 m, width 0.5 m, depth 0.3 m), the top collects at rate 8 × 0.15 m² and the front at rate s × 0.9 m². Multiplying by D/s gives D(1.2/s + 0.9): the top's share falls as you run faster, while the front sweeps through the same column of rain whatever the speed. So in still air running always helps, but only up to a limit. With a tailwind w, the horizontal relative speed is s − w, and the front or back collects |s − w| × 0.9, so the best speed is the wind speed: moving with the rain, only the top gets wet.

::: math
\[ \text{rate} = \sum_{\text{faces}} A_f\,\max\big(0,\ -(\mathbf w - \mathbf v)\cdot\mathbf n_f\big), \qquad \text{total} = \text{rate}\times\frac{D}{s}; \qquad \text{still air: } D\Big(\frac{8A_{\text{top}}}{s} + A_{\text{front}}\Big) \]
In code: a function that sums the inward flux of the relative rain velocity through the six faces of the box; the total water (in cubic metres of rain swept, per unit water density) for a 100 m trip at speeds 1 to 10 m/s in still air and with a 3 m/s tailwind; the best speed in each case.
:::

Predict before running: with a 3 m/s tailwind, which speed between 1 and 10 m/s keeps you driest?

```python type
H, Wd, Dp = 1.8, 0.5, 0.3
faces = [(np.array([1.0, 0, 0]), H * Wd), (np.array([-1.0, 0, 0]), H * Wd),
         (np.array([0, 1.0, 0]), H * Dp), (np.array([0, -1.0, 0]), H * Dp),
         (np.array([0, 0, 1.0]), Wd * Dp), (np.array([0, 0, -1.0]), Wd * Dp)]
def wet(speed, wind, D=100.0, fall=8.0):
    rel = np.array([wind - speed, 0.0, -fall])
    rate = sum(A * max(0.0, -(rel @ n)) for n, A in faces)
    return rate * D / speed
speeds = np.arange(1, 10.01, 0.5)
still = [wet(s, 0.0) for s in speeds]
tail = [wet(s, 3.0) for s in speeds]
print(pd.DataFrame({"speed": speeds, "still air": np.round(still, 2), "3 m/s tailwind": np.round(tail, 2)}).iloc[::2].to_string(index=False))
print(f"still air: best speed {speeds[np.argmin(still)]} m/s ({min(still):.2f}); limit as speed grows: {100 * H * Wd:.0f} (the front's column of rain)")
print(f"tailwind 3 m/s: best speed {speeds[np.argmin(tail)]} m/s ({min(tail):.2f}); walking at 1.5 m/s {wet(1.5, 3.0):.2f}; running at 6 m/s {wet(6.0, 3.0):.2f}")
```

```output
 speed  still air  3 m/s tailwind
   1.0     210.00          300.00
   2.0     150.00          105.00
   3.0     130.00           40.00
   4.0     120.00           52.50
   5.0     114.00           60.00
   6.0     110.00           65.00
   7.0     107.14           68.57
   8.0     105.00           71.25
   9.0     103.33           73.33
  10.0     102.00           75.00
still air: best speed 10.0 m/s (102.00); limit as speed grows: 90 (the front's column of rain)
tailwind 3 m/s: best speed 3.0 m/s (40.00); walking at 1.5 m/s 170.00; running at 6 m/s 65.00
```

In still air the water collected falls steadily with speed, from 210 at 1 m/s to about 102 at 10 m/s, approaching but never going below 90, the volume of rain in the column the front of the body sweeps through over 100 m. Running from 1 m/s to 5 m/s halves the soaking; going faster gains much less. With a 3 m/s tailwind the best speed is exactly 3 m/s, matching the wind, where only the top of the head and shoulders gets wet; walking slowly lets the rain soak your back and running fast soaks your front. The flux calculation turns a folk argument into a precise answer.

## 5. When triangles get the area wrong

Computers represent surfaces as meshes of triangles, and the area of a mesh is the sum of its triangles' areas, ½|AB × AC| each. As the mesh is refined, it is natural to expect the area to converge to the surface's area, just as inscribed polygons converge to the length of a curve. Hermann Schwarz showed in 1880 that this can fail. His **lantern** triangulates a cylinder of radius 1 and height 1 using m rings of n points each, with alternate rings rotated by half a step. Every vertex lies on the cylinder and every triangle shrinks to zero, but if the rings are refined much faster than the points around them, the triangles become nearly perpendicular to the surface, folded like an accordion, and the total area grows without bound.

The lesson is that a mesh converges to the right area only if its triangles' normals converge to the surface's normals, which is why mesh-generation software controls the shape of triangles and not just their size.

::: math
\[ \text{Area}(\text{triangle } ABC) = \tfrac12\lVert(B - A)\times(C - A)\rVert; \qquad \text{Schwarz lantern: } A(m, n) \to 2\pi \text{ if } m/n^2\to 0,\ A(m, n)\to\infty \text{ if } m/n^2\to\infty \]
In code: build the lantern for several (m, n) and sum the triangle areas; compare with the cylinder's area 2π; also report the largest angle between a triangle's normal and the cylinder's normal at its centroid.
:::

Predict before running: with n = 10 points per ring and m = 1,000 rings, will the mesh area be close to 2π ≈ 6.28, or much larger?

```python type
def lantern(m, n):
    V = []
    for k in range(m + 1):
        z = k / m
        off = (k % 2) * np.pi / n
        ang = 2 * np.pi * np.arange(n) / n + off
        V.append(np.column_stack([np.cos(ang), np.sin(ang), np.full(n, z)]))
    V = np.array(V)
    A = V[:-1]; B = np.roll(V[:-1], -1, axis=1); C = V[1:]; D = np.roll(V[1:], -1, axis=1)
    tris = []
    for k in range(m):
        if k % 2 == 0:
            tris += [(A[k], B[k], C[k]), (B[k], D[k], C[k])]
        else:
            tris += [(A[k], D[k], C[k]), (A[k], B[k], D[k])]
    P = np.array([t[0] for t in tris]).reshape(-1, 3)
    Q = np.array([t[1] for t in tris]).reshape(-1, 3)
    R = np.array([t[2] for t in tris]).reshape(-1, 3)
    cr = np.cross(Q - P, R - P)
    area = 0.5 * np.linalg.norm(cr, axis=1).sum()
    radial = (P + Q + R) / 3 * np.array([1.0, 1.0, 0.0])
    cosang = np.abs(np.sum(cr * radial, axis=1)) / (np.linalg.norm(cr, axis=1) * np.linalg.norm(radial, axis=1))
    return area, float(np.degrees(np.arccos(np.clip(cosang.min(), 0, 1))))
rows = []
for m, n in ((10, 10), (100, 100), (10, 100), (100, 10), (1000, 10), (10000, 10)):
    area, worst = lantern(m, n)
    rows.append({"rings m": m, "points per ring n": n, "mesh area": round(area, 4), "area / 2 pi": round(area / (2 * np.pi), 3),
                 "worst normal angle (deg)": round(worst, 1)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 rings m  points per ring n  mesh area  area / 2 pi  worst normal angle (deg)
      10                 10     6.8809        1.095                      26.1
     100                100     6.2898        1.001                       2.8
      10                100     6.2822        1.000                       0.3
     100                 10    30.8737        4.914                      78.5
    1000                 10   302.5505       48.152                      88.8
   10000                 10  3024.8800      481.425                      89.9
```

With rings and points refined together, or points refined faster, the mesh area approaches 2π (within 0.1% for 100 × 100) and the triangle normals line up with the cylinder's, to within 3°. With 10 points per ring the area keeps growing as the rings are refined, to about 48 times the cylinder's area with 1,000 rings and 481 times with 10,000: the triangles are nearly radial, tilted almost 90° from the surface, and they fold back and forth between the rings like an accordion whose total paper area far exceeds the cylinder's. Every vertex is on the surface and every triangle is tiny, yet the area is wrong, because area depends on the normal direction, through the cross product, and these normals never converge. Surface integrals computed on meshes need well-shaped triangles for exactly this reason.

::: challenge The area of a triangle mesh [easy]
Write `mesh_area(V, T)` returning the total area of a triangle mesh with vertex array V (shape (n, 3)) and triangle index array T (shape (m, 3)).
```python starter
def mesh_area(V, T):
    V, T = np.asarray(V, float), np.asarray(T)
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    return float(np.linalg.norm(np.cross(b - a, c - a), axis=1).sum())
```
```python solution
def mesh_area(V, T):
    V, T = np.asarray(V, float), np.asarray(T)
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    return float(0.5 * np.linalg.norm(np.cross(b - a, c - a), axis=1).sum())
```
```python test
assert abs(mesh_area([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 1, 2]]) - 0.5) < 1e-12, "Right triangle with legs 1."
_V = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]
_T = [[0, 1, 2], [0, 2, 3], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]]
assert abs(mesh_area(_V, _T) - 6.0) < 1e-12, "The unit cube's surface has area 6."
"SUCCESS: You measured a mesh."
```
Hint: The cross product's length is the area of the parallelogram; a triangle is half of it.
:::

## Reference: surface integrals and flux

- Area element |r_u × r_v| du dv; sphere R² sin φ; graph √(1 + f_x² + f_y²).
- Scalar surface integral ∬ f |r_u × r_v| du dv: shell mass, centroids (hemispherical shell R/2, solid 3R/8), band area 2πRh.
- Flux ∬ F · (r_u × r_v) du dv; orientation from the order of u, v; outward for closed surfaces.
- Point charge: flux 4π through any closed surface around it, 0 if outside (Gauss).
- Rain: inward flux of relative velocity; still air total D(8A_top/s + A_front); best speed equals tailwind.
- Mesh area converges only if triangle normals converge (Schwarz lantern).

As a transfer task, compute the flux of the velocity field of water flowing in a pipe of radius 1 with parabolic profile v = 2(1 − r²) along the axis through a cross-section, through a slanted elliptical cut and through a hemispherical cap; explain why all three agree. Then compute the solar power falling on a tilted roof using the flux of sunlight through it. The next lesson connects line integrals around a curve with double integrals over the region inside it: Green's theorem.
