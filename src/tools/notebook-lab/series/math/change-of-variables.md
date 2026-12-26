# Polar, cylindrical and spherical coordinates

Integrating over a disc in x and y means limits like y from −√(1 − x²) to √(1 − x²), and integrands like e^{−(x² + y²)} that have no antiderivative in x alone. In polar coordinates the same disc is simply 0 ≤ r ≤ 1, 0 ≤ θ < 2π, and the integrand becomes e^{−r²}. Choosing coordinates that match the shape of the region, and of the integrand, turns hard integrals into easy ones. The cost is one extra factor: the [Jacobian determinant](#/notebook-lab?lesson=math-jacobians), which says how much area or volume a small coordinate box covers. In polar coordinates it is r; in cylindrical coordinates also r; in spherical coordinates r² sin φ.

This lesson uses polar coordinates to evaluate the Gaussian integral that underlies the normal distribution, applies the general change-of-variables formula to an ellipse and a slanted region, computes volumes and moments of solids in cylindrical coordinates, models a planet's interior in spherical coordinates and checks the result against the Earth's measured moment of inertia, and shows how the Jacobian tells us to generate uniformly random points in a disc or on a sphere.

Prerequisites: [double integrals](#/notebook-lab?lesson=math-double-integrals), [Jacobians in depth](#/notebook-lab?lesson=math-jacobians) and [Monte Carlo methods](#/notebook-lab?lesson=math-monte-carlo). Run the demos in order: the first one imports the libraries the rest use.

## 1. Polar coordinates and the Gaussian integral

In polar coordinates a small box dr × dθ covers a curved patch of the plane with sides dr and r dθ, so the area element is dA = r dr dθ. The extra r is essential: forgetting it gives wrong answers, because boxes far from the origin cover more area than boxes near it.

The most famous use is the Gaussian integral. I = ∫ e^{−x²} dx over the whole line has no elementary antiderivative, but its square is a double integral over the plane, I² = ∬ e^{−(x² + y²)} dA, which in polar coordinates is ∫₀^{2π} ∫₀^∞ e^{−r²} r dr dθ. Now the r makes the inner integral elementary: it equals ½, so I² = π and I = √π. This is why √(2π) appears in the normal density.

::: math
\[ dA = r\,dr\,d\theta; \qquad \Big(\int_{-\infty}^{\infty} e^{-x^2}dx\Big)^2 = \int_0^{2\pi}\!\!\int_0^\infty e^{-r^2}\,r\,dr\,d\theta = 2\pi\cdot\tfrac12 = \pi \]
In code: compute ∫e^{−x²} with quad and compare with √π; evaluate the polar double integral numerically with and without the factor r; compute the mass of a disc of radius 2 with density e^{−r} in polar and Cartesian coordinates and compare the number of function evaluations.
:::

Predict before running: what does the polar integral give if the factor r is forgotten?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate

I1, _ = integrate.quad(lambda x: math.exp(-x * x), -np.inf, np.inf)
with_r, _ = integrate.dblquad(lambda r, t: math.exp(-r * r) * r, 0, 2 * math.pi, 0, np.inf)
without_r, _ = integrate.dblquad(lambda r, t: math.exp(-r * r), 0, 2 * math.pi, 0, np.inf)
print(f"integral of exp(-x^2): {I1:.10f}; sqrt(pi) = {math.sqrt(math.pi):.10f}; squared {I1 ** 2:.10f}")
print(f"polar double integral with r: {with_r:.10f} (pi = {math.pi:.10f}); without r: {without_r:.10f} (= pi^(3/2))")
calls = {"polar": 0, "cartesian": 0}
def dens_polar(r, t):
    calls["polar"] += 1
    return math.exp(-r) * r
def dens_cart(y, x):
    calls["cartesian"] += 1
    return math.exp(-math.hypot(x, y))
Mp, _ = integrate.dblquad(dens_polar, 0, 2 * math.pi, 0, 2)
Mc, _ = integrate.dblquad(dens_cart, -2, 2, lambda x: -math.sqrt(4 - x * x), lambda x: math.sqrt(4 - x * x))
print(f"disc mass with density e^-r: polar {Mp:.10f} ({calls['polar']} evaluations), Cartesian {Mc:.10f} ({calls['cartesian']} evaluations)")
print(f"exact 2 pi (1 - 3 e^-2) = {2 * math.pi * (1 - 3 * math.exp(-2)):.10f}")
```

```output
integral of exp(-x^2): 1.7724538509; sqrt(pi) = 1.7724538509; squared 3.1415926536
polar double integral with r: 3.1415926536 (pi = 3.1415926536); without r: 5.5683279968 (= pi^(3/2))
disc mass with density e^-r: polar 3.7321753177 (441 evaluations), Cartesian 3.7321753177 (47985 evaluations)
exact 2 pi (1 - 3 e^-2) = 3.7321753177
```

The one-dimensional integral equals √π to every printed digit, and the polar double integral equals π exactly as the calculation predicts. Without the factor r the result is π^{3/2}, a different number: the integral then weights the region near the origin as heavily as the far-away rings, which is simply wrong. For the disc with radially decreasing density, polar coordinates give the exact mass with 441 function evaluations, against 47,985 in Cartesian coordinates, whose integrand has a kink at the origin and whose limits are curved. Matching coordinates to symmetry makes integrals both easier and cheaper.

::: challenge Integrating in polar coordinates [easy]
Write `polar_integral(g, R, n)` approximating ∬ over the disc of radius R of a function given in polar form g(r, θ) (elementwise on arrays), using the midpoint rule with n cells in r and n in θ, including the factor r.
```python starter
def polar_integral(g, R, n):
    hr, ht = R / n, 2 * np.pi / n
    r, t = np.meshgrid(hr * (np.arange(n) + 0.5), ht * (np.arange(n) + 0.5))
    return float(np.sum(g(r, t)) * hr * ht)
```
```python solution
def polar_integral(g, R, n):
    hr, ht = R / n, 2 * np.pi / n
    r, t = np.meshgrid(hr * (np.arange(n) + 0.5), ht * (np.arange(n) + 0.5))
    return float(np.sum(g(r, t) * r) * hr * ht)
```
```python test
assert abs(polar_integral(lambda r, t: np.ones_like(r), 2.0, 50) - 4 * np.pi) < 1e-9, "Area of a disc of radius 2."
assert abs(polar_integral(lambda r, t: np.exp(-r), 2.0, 400) - 2 * np.pi * (1 - 3 * np.exp(-2))) < 1e-4, "The disc mass from the demo."
assert abs(polar_integral(lambda r, t: (r * np.cos(t)) ** 2, 1.0, 200) - np.pi / 4) < 1e-4, "Integral of x^2 over the unit disc."
"SUCCESS: You integrated in polar coordinates."
```
Hint: The midpoint rule in (r, θ) is the same as in (x, y), except the integrand is multiplied by r.
:::

## 2. The general change-of-variables formula

Polar coordinates are one case of a general rule. If a map T sends a region S in the (u, v) plane one-to-one onto a region R in the (x, y) plane, then ∬_R f dx dy = ∬_S f(T(u, v)) |det J_T| du dv. The absolute Jacobian determinant is the local area magnification of T. A good choice of T makes the region S a rectangle, or makes the integrand simpler, or both.

For the ellipse x²/a² + y²/b² ≤ 1, the map x = a u, y = b v turns it into the unit disc, with |det J| = ab, so its area is πab. For a slanted parallelogram bounded by lines x + y = 0, 2 and x − 2y = 0, 3, choosing u = x + y and v = x − 2y turns it into a rectangle.

::: math
\[ \iint_R f(x, y)\,dx\,dy = \iint_S f\big(T(u, v)\big)\,\Big|\det\frac{\partial(x, y)}{\partial(u, v)}\Big|\,du\,dv, \qquad \frac{\partial(x, y)}{\partial(u, v)} = \Big(\frac{\partial(u, v)}{\partial(x, y)}\Big)^{-1} \]
In code: the ellipse's area and its integral of x² via the scaling map, against Monte Carlo; the integral of (x + y)² e^{x − 2y} over the parallelogram 0 ≤ x + y ≤ 2, 0 ≤ x − 2y ≤ 3 using u, v (the Jacobian of (x, y) with respect to (u, v) is the inverse of the easy one), against a Monte Carlo estimate in x, y.
:::

Predict before running: what is |det J| for the map from (u, v) back to (x, y) when u = x + y and v = x − 2y?

```python type
a, b = 3.0, 1.5
area_ellipse = integrate.dblquad(lambda r, t: a * b * r, 0, 2 * math.pi, 0, 1)[0]
x2_ellipse = integrate.dblquad(lambda r, t: (a * r * math.cos(t)) ** 2 * a * b * r, 0, 2 * math.pi, 0, 1)[0]
rng = np.random.default_rng(213)
P = rng.uniform([-a, -b], [a, b], (1_000_000, 2))
inside = (P[:, 0] / a) ** 2 + (P[:, 1] / b) ** 2 <= 1
box = 4 * a * b
print(f"ellipse area: change of variables {area_ellipse:.6f}, pi a b = {math.pi * a * b:.6f}, Monte Carlo {box * inside.mean():.4f}")
print(f"integral of x^2 over the ellipse: {x2_ellipse:.6f}, exact pi a^3 b / 4 = {math.pi * a ** 3 * b / 4:.6f}, Monte Carlo {box * np.mean(P[:, 0] ** 2 * inside):.4f}")
J_uv_xy = np.array([[1.0, 1.0], [1.0, -2.0]])
detJ = abs(1 / np.linalg.det(J_uv_xy))
val_uv, _ = integrate.dblquad(lambda v, u: u ** 2 * math.exp(v) * detJ, 0, 2, 0, 3)
Q = rng.uniform([-1, -1.5], [2.5, 1.5], (1_000_000, 2))
uu, vv = Q[:, 0] + Q[:, 1], Q[:, 0] - 2 * Q[:, 1]
ins = (uu >= 0) & (uu <= 2) & (vv >= 0) & (vv <= 3)
box_q = 3.5 * 3.0
mc = box_q * np.mean((uu ** 2) * np.exp(vv) * ins)
print(f"|det d(x,y)/d(u,v)| = {detJ:.6f}; parallelogram integral via (u, v): {val_uv:.5f}; exact (8/3)(e^3 - 1)/3 = {(8 / 3) * (math.e ** 3 - 1) / 3:.5f}; Monte Carlo {mc:.3f}")
```

```output
ellipse area: change of variables 14.137167, pi a b = 14.137167, Monte Carlo 14.1321
integral of x^2 over the ellipse: 31.808626, exact pi a^3 b / 4 = 31.808626, Monte Carlo 31.7813
|det d(x,y)/d(u,v)| = 0.333333; parallelogram integral via (u, v): 16.96492; exact (8/3)(e^3 - 1)/3 = 16.96492; Monte Carlo 17.014
```

The scaling map gives the ellipse's area as πab and its integral of x² as πa³b/4, and a million random points agree to the expected precision. For the parallelogram, the map (x, y) ↦ (u, v) has the easy Jacobian with determinant −3, so the map back has |det J| = 1/3: each unit square in the (u, v) rectangle corresponds to one third of a unit of area in the parallelogram. With that factor the integral becomes a product of two one-variable integrals, (8/3)(e³ − 1)/3, matching both dblquad on the rectangle and a Monte Carlo estimate over the original slanted region. Computing the Jacobian of the easy direction and inverting it is often the quickest route.

## 3. Cylindrical coordinates

In three dimensions, **cylindrical coordinates** (r, θ, z) are polar coordinates in the horizontal plane plus the height z, with volume element dV = r dr dθ dz. They suit anything with an axis of symmetry: pipes, tanks, cones, paraboloids, rotating machinery. A solid of revolution whose radius at height z is R(z) has volume ∫ π R(z)² dz, and its moment of inertia about the axis is ∫∫∫ r² ρ dV.

The demo computes the volume of water in a paraboloid bowl filled to different depths, and the moment of inertia of a solid cone about its axis, checking each against a formula.

::: math
\[ dV = r\,dr\,d\theta\,dz; \qquad \text{bowl } z \ge r^2 \text{ filled to } h: V = \int_0^{2\pi}\!\!\int_0^{\sqrt h}(h - r^2)\,r\,dr\,d\theta = \frac{\pi h^2}{2}; \qquad I_{\text{cone}} = \frac{3}{10}MR^2 \]
In code: volumes of the bowl filled to depths 0.5, 1 and 2 by tplquad in cylindrical coordinates; the mass and moment of inertia of a uniform solid cone of radius 1 and height 2 (radius shrinking linearly with height), with I/(MR²) compared with 3/10.
:::

Predict before running: when the water depth doubles, by what factor does the volume in the paraboloid bowl grow?

```python type
for h in (0.5, 1.0, 2.0):
    V, _ = integrate.tplquad(lambda z, r, t: r, 0, 2 * math.pi, 0, math.sqrt(h), lambda t, r: r * r, lambda t, r: h)
    print(f"bowl z >= r^2 filled to depth {h}: volume {V:.6f}, pi h^2 / 2 = {math.pi * h * h / 2:.6f}")
R_c, H_c = 1.0, 2.0
M, _ = integrate.tplquad(lambda r, t, z: r, 0, H_c, 0, 2 * math.pi, 0, lambda z, t: R_c * (1 - z / H_c))
I, _ = integrate.tplquad(lambda r, t, z: r ** 3, 0, H_c, 0, 2 * math.pi, 0, lambda z, t: R_c * (1 - z / H_c))
print(f"cone: volume (density 1) {M:.6f} (pi R^2 H / 3 = {math.pi * R_c ** 2 * H_c / 3:.6f}); I = {I:.6f}; I/(M R^2) = {I / (M * R_c ** 2):.6f} (3/10)")
```

```output
bowl z >= r^2 filled to depth 0.5: volume 0.392699, pi h^2 / 2 = 0.392699
bowl z >= r^2 filled to depth 1.0: volume 1.570796, pi h^2 / 2 = 1.570796
bowl z >= r^2 filled to depth 2.0: volume 6.283185, pi h^2 / 2 = 6.283185
cone: volume (density 1) 2.094395 (pi R^2 H / 3 = 2.094395); I = 0.628319; I/(M R^2) = 0.300000 (3/10)
```

The volume in the paraboloid bowl is πh²/2, so doubling the depth multiplies the volume by four, not two, because the bowl widens as it rises; the triple integrals match the formula at each depth. The solid cone's volume is πR²H/3 and its moment of inertia about its axis is 3/10 MR², smaller than a cylinder's ½ MR² because more of the cone's mass is near the axis (it narrows towards the tip). Notice that the order of integration was chosen to make the limits simple: for the bowl, z from r² up to h; for the cone, r out to the radius at height z.

## 4. Spherical coordinates and the inside of a planet

**Spherical coordinates** (ρ, φ, θ), distance from the centre, angle from the north pole and longitude, have volume element dV = ρ² sin φ dρ dφ dθ. The ρ² reflects that shells further out have more area, and sin φ that circles of latitude shrink towards the poles. For a planet whose density depends only on the distance from the centre, all the angular integrals give 4π, leaving one-dimensional integrals: M = ∫ 4πρ² ρ_d(ρ) dρ.

A planet's **moment of inertia factor** I/(MR²) reveals how concentrated its mass is towards the centre: 0.4 for a uniform ball, less if the core is dense. The Earth's measured value, from the precession of its axis, is about 0.3307, which is how we know it has a dense iron core. The demo computes the factor for a uniform ball, for a simple two-layer Earth model (a core of radius 0.55 R and density about 11,000 kg/m³ in a mantle of about 4,500 kg/m³), and finds the core density that reproduces both the Earth's mass and its moment of inertia factor.

::: math
\[ dV = \rho^2\sin\varphi\,d\rho\,d\varphi\,d\theta; \qquad M = \int_0^R 4\pi\rho^2\,\rho_d(\rho)\,d\rho, \qquad I = \frac{8\pi}{3}\int_0^R \rho^4\,\rho_d(\rho)\,d\rho \]
In code: check the volume of a ball with tplquad in spherical coordinates; compute I/(MR²) for a uniform ball and for the two-layer model; then solve for core and mantle densities matching the Earth's mass 5.972 × 10²⁴ kg and factor 0.3307 with radius 6.371 × 10⁶ m and core radius 3.48 × 10⁶ m.
:::

Predict before running: will the two-layer Earth's moment of inertia factor be above or below 0.4?

```python type
V, _ = integrate.tplquad(lambda rho, phi, th: rho ** 2 * math.sin(phi), 0, 2 * math.pi, 0, math.pi, 0, 1.0)
print(f"unit ball volume by spherical coordinates: {V:.8f}; 4 pi / 3 = {4 * math.pi / 3:.8f}")
R_E = 6.371e6
def factor(density):
    M = integrate.quad(lambda r: 4 * math.pi * r ** 2 * density(r), 0, R_E, points=[0.546 * R_E])[0]
    I = integrate.quad(lambda r: 8 * math.pi / 3 * r ** 4 * density(r), 0, R_E, points=[0.546 * R_E])[0]
    return M, I / (M * R_E ** 2)
M_u, k_u = factor(lambda r: 5500.0)
M_2, k_2 = factor(lambda r: 11000.0 if r < 0.546 * R_E else 4500.0)
print(f"uniform ball: factor {k_u:.4f}; two-layer model: mass {M_2:.3e} kg, factor {k_2:.4f}")
rc = 3.48e6
A = np.array([[4 / 3 * math.pi * rc ** 3, 4 / 3 * math.pi * (R_E ** 3 - rc ** 3)],
              [8 * math.pi / 15 * rc ** 5, 8 * math.pi / 15 * (R_E ** 5 - rc ** 5)]])
M_E, k_E = 5.972e24, 0.3307
rho_core, rho_mantle = np.linalg.solve(A, [M_E, k_E * M_E * R_E ** 2])
print(f"densities matching Earth's mass and factor: core {rho_core:.0f} kg/m^3, mantle {rho_mantle:.0f} kg/m^3 (mean density {M_E / (4 / 3 * math.pi * R_E ** 3):.0f})")
```

```output
unit ball volume by spherical coordinates: 4.18879020; 4 pi / 3 = 4.18879020
uniform ball: factor 0.4000; two-layer model: mass 6.020e+24 kg, factor 0.3466
densities matching Earth's mass and factor: core 12505 kg/m^3, mantle 4152 kg/m^3 (mean density 5513)
```

The spherical-coordinate triple integral gives the ball's volume 4π/3, the factor sin φ doing exactly the work of shrinking the circles of latitude. A uniform ball has moment of inertia factor 0.4; the two-layer model, with its dense core, has a smaller factor, 0.3466, heading towards the Earth's measured 0.3307, and a total mass of 6.02 × 10²⁴ kg, within 1% of the real value. Solving the two linear equations for mass and moment of inertia gives a core density of about 12,500 kg/m³ and a mantle density of about 4,150 kg/m³, against a mean density of 5,513 kg/m³,, close to the averages in seismological models of the Earth (the real core is iron and nickel under enormous pressure). Two numbers measured from outside the planet, its mass and how it precesses, together with these integrals, reveal what lies thousands of kilometres beneath our feet.

## 5. Uniform random points: the Jacobian as a recipe

The Jacobian also tells us how to *sample* uniformly. Choosing r uniformly in [0, 1] and θ uniformly in [0, 2π) does not give uniform points in the unit disc: the density in (r, θ) must be proportional to the area element r, so too many points land near the centre. The fix is inverse-transform sampling of r with density 2r on [0, 1]: its distribution function is r², so r = √U with U uniform. On the sphere, choosing the latitude angle φ uniformly crowds points at the poles, because the area element contains sin φ; the fix is to choose cos φ uniformly in [−1, 1] (Archimedes' hat-box theorem: equal heights of the sphere have equal areas).

::: math
\[ \text{disc: } p(r, \theta) \propto r \implies r = \sqrt U,\ \theta = 2\pi V; \qquad \text{sphere: } p(\varphi, \theta) \propto \sin\varphi \implies \cos\varphi = 2U - 1,\ \theta = 2\pi V \]
In code: 200,000 points in the unit disc by naive (r uniform) and correct (r = √U) polar sampling; compare the fraction inside radius ½ with its true value ¼; for the sphere, compare the fraction within 30° of the north pole for naive φ uniform and correct cos φ uniform with the exact fraction (1 − cos 30°)/2.
:::

Predict before running: with r chosen uniformly, what fraction of points will land within radius ½?

```python type
N = 200_000
U, Vv = rng.random(N), rng.random(N)
r_naive, r_correct = U, np.sqrt(U)
print(f"fraction inside r < 1/2: naive {np.mean(r_naive < 0.5):.4f}, correct {np.mean(r_correct < 0.5):.4f}, true 0.25")
phi_naive = np.pi * rng.random(N)
phi_correct = np.arccos(2 * rng.random(N) - 1)
cap = math.radians(30)
print(f"fraction within 30 degrees of the north pole: naive {np.mean(phi_naive < cap):.4f}, correct {np.mean(phi_correct < cap):.4f}, true {(1 - math.cos(cap)) / 2:.4f}")
fig, ax = plt.subplots(1, 2, figsize=(8, 4))
th = 2 * np.pi * Vv[:3000]
ax[0].scatter(r_naive[:3000] * np.cos(th), r_naive[:3000] * np.sin(th), s=1); ax[0].set_title("r uniform (wrong)")
ax[1].scatter(r_correct[:3000] * np.cos(th), r_correct[:3000] * np.sin(th), s=1); ax[1].set_title("r = sqrt(U) (uniform)")
for a_ in ax:
    a_.set_aspect("equal")
plt.show()
```

```output
fraction inside r < 1/2: naive 0.4998, correct 0.2501, true 0.25
fraction within 30 degrees of the north pole: naive 0.1662, correct 0.0671, true 0.0670
```

With r uniform, 0.4998 of the points (half) fall inside radius ½, although that inner disc has only a quarter of the area: the picture shows the crowding at the centre. With r = √U, the fraction is 0.25, as uniform sampling requires. On the sphere, choosing φ uniformly puts 0.166 of the points within 30° of the north pole, about two and a half times too many, while choosing cos φ uniformly gives the true fraction (1 − cos 30°)/2 ≈ 0.067. The same Jacobian factor that appears in the integral appears in the sampling recipe, because a uniform distribution on a region is just the area or volume element, normalised.

::: challenge Uniform points in a disc [medium]
Write `uniform_disc(n, R, seed)` returning an (n, 2) array of points uniformly distributed in the disc of radius R centred at the origin, using `np.random.default_rng(seed)`: draw n values U then n values V, set r = R√U and θ = 2πV.
```python starter
def uniform_disc(n, R, seed):
    rr = np.random.default_rng(seed)
    U, V = rr.random(n), rr.random(n)
    return np.column_stack([R * U * np.cos(2 * np.pi * V), R * U * np.sin(2 * np.pi * V)])
```
```python solution
def uniform_disc(n, R, seed):
    rr = np.random.default_rng(seed)
    U, V = rr.random(n), rr.random(n)
    r, t = R * np.sqrt(U), 2 * np.pi * V
    return np.column_stack([r * np.cos(t), r * np.sin(t)])
```
```python test
_P = uniform_disc(200000, 2.0, 1)
assert _P.shape == (200000, 2) and np.all(np.hypot(_P[:, 0], _P[:, 1]) <= 2.0 + 1e-12), "Points lie in the disc."
assert abs(np.mean(np.hypot(_P[:, 0], _P[:, 1]) < 1.0) - 0.25) < 0.005, "A quarter of the points within half the radius."
assert abs(np.mean(_P[:, 0] > 0) - 0.5) < 0.005 and abs(np.mean(_P[:, 0] ** 2) - 1.0) < 0.02, "Symmetric, with E[x^2] = R^2/4."
"SUCCESS: You sampled uniformly from a disc."
```
Hint: The square root on U is what corrects for the area element r.
:::

## Reference: polar, cylindrical and spherical coordinates

- Polar: dA = r dr dθ; Gaussian integral ∫e^{−x²} = √π via I² = π.
- General: ∬_R f dx dy = ∬_S f(T(u, v)) |det J_T| du dv; the Jacobian of the inverse map is the inverse matrix.
- Ellipse area πab via x = au, y = bv.
- Cylindrical: dV = r dr dθ dz; solids of revolution; cone I = 3/10 MR².
- Spherical: dV = ρ² sin φ dρ dφ dθ; radial density: M = ∫4πρ²ρ_d dρ, I = (8π/3)∫ρ⁴ρ_d dρ; Earth's factor 0.3307 < 0.4 reveals a dense core.
- Uniform sampling: disc r = R√U; sphere cos φ uniform on [−1, 1].

As a transfer task, compute the volume and centre of mass of an ice-cream cone shape: the solid inside the sphere ρ = 1 and inside the cone φ ≤ π/6, using spherical coordinates, and check both by Monte Carlo with points sampled uniformly in the unit ball (using your knowledge of the correct radial sampling, r = U^{1/3}). Then compute the gravitational potential at the surface of the two-layer Earth model and compare with GM/R. The next lesson extends the integral to three dimensions in general: triple integrals.
