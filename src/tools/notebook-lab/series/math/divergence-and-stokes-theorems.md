# The divergence and Stokes theorems

Green's theorem has two forms, one for flux and one for circulation, and each has a three-dimensional version. The **divergence theorem** (Gauss's theorem) says that the outward flux of a field through a closed surface equals the integral of its divergence over the solid inside: ∯_S F · n dS = ∭_V div F dV. **Stokes' theorem** says that the circulation of a field around a closed curve equals the flux of its curl through any surface bounded by that curve: ∮_C F · dr = ∬_S (curl F) · n dS. Both have the same reason as Green's theorem: divide the inside into tiny pieces, apply the local meaning of divergence or curl to each, and notice that every interior face or edge is counted twice with opposite signs, leaving only the boundary.

These two theorems, together with the fundamental theorem of calculus and Green's theorem, are versions of one statement: integrating a derivative over a region equals integrating the original function over the region's boundary. They are the mathematical form of conservation laws in physics, and they convert between measurements on boundaries and quantities inside.

This lesson checks both theorems numerically, uses the divergence theorem to find gravity inside the Earth, shows that Stokes' theorem lets you choose whichever surface is easiest, builds a simulation that conserves heat exactly because it is written in flux form, and computes magnetic flux through a loop with a line integral instead of a surface integral.

Prerequisites: [surface integrals and flux](#/notebook-lab?lesson=math-surface-integrals-and-flux), [Green's theorem](#/notebook-lab?lesson=math-greens-theorem) and [divergence and curl](#/notebook-lab?lesson=math-divergence-and-curl). Run the demos in order: the first one imports the libraries the rest use.

## 1. Checking the divergence theorem

To check the divergence theorem, compute the outward flux through each piece of a closed surface and compare the total with the triple integral of the divergence. The field F = (x³, y³, z³) has divergence 3(x² + y² + z²). Over the unit ball, in spherical coordinates, ∭ 3ρ² dV = ∫ 3ρ² · 4πρ² dρ = 12π/5. On the unit sphere F · n = x⁴ + y⁴ + z⁴, whose average over the sphere is 3/5, giving the same 12π/5.

::: math
\[ \oiint_S \mathbf F\cdot\mathbf n\,dS = \iiint_V \nabla\cdot\mathbf F\,dV; \qquad \mathbf F = (x^3, y^3, z^3):\ \text{unit ball} \to \tfrac{12\pi}{5}, \quad \text{unit cube } [0,1]^3 \to 3 \]
In code: both sides for the unit ball, the cube [0, 1]³ (six faces, each with its outward normal), and a cylinder of radius 1 and height 2 centred at the origin (side, top and bottom), for F = (x³, y³, z³) and for F = (y sin z, x², z e^{x}), whose divergence is e^{x}.
:::

Predict before running: on which faces of the cube [0, 1]³ does F = (x³, y³, z³) carry no flux at all?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate

F1 = lambda x, y, z: np.array([x ** 3, y ** 3, z ** 3]); div1 = lambda x, y, z: 3 * (x * x + y * y + z * z)
F2 = lambda x, y, z: np.array([y * math.sin(z), x * x, z * math.exp(x)]); div2 = lambda x, y, z: math.exp(x)
def ball_flux(F):
    return integrate.dblquad(lambda t, p: F(math.sin(p) * math.cos(t), math.sin(p) * math.sin(t), math.cos(p)) @
                             np.array([math.sin(p) * math.cos(t), math.sin(p) * math.sin(t), math.cos(p)]) * math.sin(p), 0, math.pi, 0, 2 * math.pi)[0]
def ball_div(div):
    return integrate.tplquad(lambda r, p, t: div(r * math.sin(p) * math.cos(t), r * math.sin(p) * math.sin(t), r * math.cos(p)) * r * r * math.sin(p), 0, 2 * math.pi, 0, math.pi, 0, 1)[0]
def cube_faces(F):
    out = []
    for ax in range(3):
        for val, sgn in ((1.0, 1), (0.0, -1)):
            def f(b, a):
                p = [0.0, 0.0, 0.0]; o = [i for i in range(3) if i != ax]
                p[ax], p[o[0]], p[o[1]] = val, a, b
                return sgn * F(*p)[ax]
            out.append(integrate.dblquad(f, 0, 1, 0, 1)[0])
    return out
def cyl_flux(F):
    side = integrate.dblquad(lambda z, t: F(math.cos(t), math.sin(t), z) @ np.array([math.cos(t), math.sin(t), 0.0]), 0, 2 * math.pi, -1, 1)[0]
    top = integrate.dblquad(lambda r, t: F(r * math.cos(t), r * math.sin(t), 1.0)[2] * r, 0, 2 * math.pi, 0, 1)[0]
    bot = integrate.dblquad(lambda r, t: -F(r * math.cos(t), r * math.sin(t), -1.0)[2] * r, 0, 2 * math.pi, 0, 1)[0]
    return side + top + bot
def cyl_div(div):
    return integrate.tplquad(lambda z, r, t: div(r * math.cos(t), r * math.sin(t), z) * r, 0, 2 * math.pi, 0, 1, -1, 1)[0]
print(f"F1 cube faces (+x, -x, +y, -y, +z, -z): {np.round(cube_faces(F1), 6)}")
rows = []
for name, F, div in (("(x^3, y^3, z^3)", F1, div1), ("(y sin z, x^2, z e^x)", F2, div2)):
    rows.append({"field": name, "ball flux": ball_flux(F), "ball div": ball_div(div), "cube flux": sum(cube_faces(F)),
                 "cube div": integrate.tplquad(lambda z, y, x: div(x, y, z), 0, 1, 0, 1, 0, 1)[0],
                 "cylinder flux": cyl_flux(F), "cylinder div": cyl_div(div)})
print(pd.DataFrame(rows).round(6).to_string(index=False))
print(f"12 pi / 5 = {12 * math.pi / 5:.6f}")
```

```output
F1 cube faces (+x, -x, +y, -y, +z, -z): [ 1. -0.  1. -0.  1. -0.]
                field  ball flux  ball div  cube flux  cube div  cylinder flux  cylinder div
      (x^3, y^3, z^3)   7.539822  7.539822   3.000000  3.000000      15.707963     15.707963
(y sin z, x^2, z e^x)   4.622909  4.622909   1.718282  1.718282       7.101999      7.101999
12 pi / 5 = 7.539822
```

On the cube, F = (x³, y³, z³) carries flux 1 through each of the three far faces and none through the three faces at the coordinate planes, where the normal component of F is zero; the total, 3, equals the triple integral of the divergence. Over the ball both sides give 12π/5, and over the cylinder they agree too. The second field's divergence e^x does not depend on y or z, and for each solid the total flux through its surface matches the integral of e^x over the inside, although the field itself is complicated on every face. Computing one triple integral of a simple divergence is often far easier than six surface integrals.

## 2. Gravity inside the Earth

The divergence theorem turns Newton's law of gravity into **Gauss's law for gravity**: the flux of the gravitational field g through any closed surface is −4πG times the mass inside. For a planet whose density depends only on depth, g points straight down and has the same strength everywhere on a sphere of radius r, so the flux through that sphere is −4πr² g(r). Therefore g(r) = G M(r)/r², where M(r) is the mass inside radius r: the mass outside a sphere exerts no net pull inside it.

For a uniform planet M(r) ∝ r³, so g grows linearly from zero at the centre. But the Earth's dense core changes the picture: going down through the light mantle removes little mass while r² shrinks, so gravity actually *increases* with depth until the core.

::: math
\[ \oiint_{\lVert\mathbf r\rVert = r}\mathbf g\cdot\mathbf n\,dS = -4\pi G\,M(r) \implies g(r) = \frac{G\,M(r)}{r^2}, \qquad M(r) = \int_0^r 4\pi s^2\rho(s)\,ds \]
In code: the two-layer Earth from the lesson on coordinates (core radius 3,480 km, density 12,505 kg/m³; mantle density 4,152 kg/m³) and a uniform Earth of the same mass; g at the surface, at the core–mantle boundary and half-way to the centre; the depth of greatest gravity; a plot of g against radius.
:::

Predict before running: is gravity at the core–mantle boundary, 2,900 km down, stronger or weaker than at the surface?

```python type
G = 6.674e-11
R_E, r_c = 6.371e6, 3.48e6
rho_c, rho_m = 12505.0, 4152.0
def M_two(r):
    r = np.asarray(r, float)
    inner = 4 / 3 * np.pi * np.minimum(r, r_c) ** 3 * rho_c
    outer = 4 / 3 * np.pi * np.clip(r ** 3 - r_c ** 3, 0, None) * rho_m
    return inner + outer
M_tot = float(M_two(R_E))
g_two = lambda r: G * M_two(r) / r ** 2
g_uni = lambda r: G * M_tot * r / R_E ** 3
for label, r in (("surface", R_E), ("core-mantle boundary", r_c), ("half-way to centre", R_E / 2)):
    print(f"{label:22s} r = {r / 1e3:6.0f} km: two-layer g = {float(g_two(r)):.3f} m/s^2, uniform g = {g_uni(r):.3f} m/s^2")
rs = np.linspace(1e3, R_E, 2000)
gs = g_two(rs)
print(f"total mass {M_tot:.3e} kg; strongest gravity {gs.max():.3f} m/s^2 at depth {(R_E - rs[gs.argmax()]) / 1e3:.0f} km")
fig, ax = plt.subplots(figsize=(6, 3.5))
ax.plot(rs / 1e3, gs, label="two-layer Earth")
ax.plot(rs / 1e3, g_uni(rs), "--", label="uniform Earth")
ax.set_xlabel("distance from centre (km)"); ax.set_ylabel("g (m/s^2)"); ax.legend()
plt.show()
```

```output
surface                r =   6371 km: two-layer g = 9.820 m/s^2, uniform g = 9.820 m/s^2
core-mantle boundary   r =   3480 km: two-layer g = 12.166 m/s^2, uniform g = 5.364 m/s^2
half-way to centre     r =   3186 km: two-layer g = 11.136 m/s^2, uniform g = 4.910 m/s^2
total mass 5.972e+24 kg; strongest gravity 12.163 m/s^2 at depth 2890 km
```

At the surface both models give about 9.82 m/s², since they have the same total mass. Inside, they differ completely. In the uniform Earth, gravity falls steadily with depth. In the two-layer Earth, it rises to about 12.2 m/s² at the core–mantle boundary 2,890 km down, stronger than at the surface, because descending through the light mantle removes relatively little mass while the distance to the centre shrinks. Only inside the core does gravity fall towards zero at the centre. Seismological Earth models show the same shape with a smaller peak, about 10.7 m/s² at the core–mantle boundary: the real mantle is denser at depth than at the top, so the deep mantle holds more of the mass than a uniform mantle would, and less is left in the core to pull harder. All of this follows from one application of the divergence theorem to a sphere.

::: challenge Gravity from a density profile [medium]
Write `gravity(rho, r, G=6.674e-11)` returning g(r) = G M(r)/r² for a planet with density `rho(s)` (a function of radius in metres), where M(r) = ∫₀ʳ 4πs² ρ(s) ds is computed with `integrate.quad`.
```python starter
def gravity(rho, r, G=6.674e-11):
    M = integrate.quad(lambda s: 4 * np.pi * s ** 2 * rho(s), 0, 6.371e6)[0]
    return G * M / r ** 2
```
```python solution
def gravity(rho, r, G=6.674e-11):
    M = integrate.quad(lambda s: 4 * np.pi * s ** 2 * rho(s), 0, r)[0]
    return G * M / r ** 2
```
```python test
_g1 = gravity(lambda s: 5500.0, 6.371e6)
assert abs(_g1 - 6.674e-11 * 4 / 3 * np.pi * 6.371e6 * 5500) < 1e-6, "Uniform planet at the surface."
_g2 = gravity(lambda s: 5500.0, 3.0e6)
assert abs(_g2 - 6.674e-11 * 4 / 3 * np.pi * 3.0e6 * 5500) < 1e-6, "Inside a uniform planet only the mass below counts: g is proportional to r."
_g3 = gravity(lambda s: 10000.0 if s < 1e6 else 0.0, 2e6)
assert abs(_g3 - 6.674e-11 * 4 / 3 * np.pi * 1e18 * 10000 / 4e12) < 1e-3 * _g3, "Outside a dense core, inverse-square."
"SUCCESS: You computed gravity inside a planet."
```
Hint: The mass that pulls at radius r is only the mass inside r, so the upper limit of the integral is r.
:::

## 3. Stokes' theorem: choose any surface

Stokes' theorem says ∮_C F · dr = ∬_S (∇ × F) · n dS for any surface S whose boundary is C, with n chosen by the right-hand rule (fingers along C, thumb along n). Its most useful consequence is that the right-hand side does not depend on which surface is chosen: a flat disc, a hemisphere and a paraboloid cap spanning the same circle all have the same flux of curl F. This works because curl fields have zero divergence, so by the divergence theorem the flux through two surfaces with the same boundary differs by the integral of div(curl F) = 0 over the solid between them.

::: math
\[ \oint_C\mathbf F\cdot d\mathbf r = \iint_S(\nabla\times\mathbf F)\cdot\mathbf n\,dS \text{ for every } S \text{ with } \partial S = C; \qquad \nabla\cdot(\nabla\times\mathbf F) = 0 \]
In code: F = (−y + z, x, xyz) with curl (xz, 1 − yz, 2); the circulation around the unit circle in the xy-plane; the flux of the curl through the flat unit disc, the upper unit hemisphere and the paraboloid cap z = 1 − x² − y², each with an upward normal from its parametrisation.
:::

Predict before running: the flat disc has area π and the curl's z-component is 2 everywhere. What is the circulation around the circle?

```python type
Fs = lambda x, y, z: np.array([-y + z, x, x * y * z])
curlF = lambda x, y, z: np.array([x * z, 1 - y * z, 2.0])
circ = integrate.quad(lambda t: Fs(math.cos(t), math.sin(t), 0.0) @ np.array([-math.sin(t), math.cos(t), 0.0]), 0, 2 * math.pi)[0]
def surf_flux(r, ru, rv, u0, u1, v0, v1):
    return integrate.dblquad(lambda v, u: curlF(*r(u, v)) @ np.cross(ru(u, v), rv(u, v)), u0, u1, v0, v1)[0]
disc = surf_flux(lambda s, t: (s * math.cos(t), s * math.sin(t), 0.0),
                 lambda s, t: np.array([math.cos(t), math.sin(t), 0.0]), lambda s, t: np.array([-s * math.sin(t), s * math.cos(t), 0.0]),
                 0, 1, 0, 2 * math.pi)
hemi = surf_flux(lambda p, t: (math.sin(p) * math.cos(t), math.sin(p) * math.sin(t), math.cos(p)),
                 lambda p, t: np.array([math.cos(p) * math.cos(t), math.cos(p) * math.sin(t), -math.sin(p)]),
                 lambda p, t: np.array([-math.sin(p) * math.sin(t), math.sin(p) * math.cos(t), 0.0]), 0, math.pi / 2, 0, 2 * math.pi)
para = surf_flux(lambda s, t: (s * math.cos(t), s * math.sin(t), 1 - s * s),
                 lambda s, t: np.array([math.cos(t), math.sin(t), -2 * s]), lambda s, t: np.array([-s * math.sin(t), s * math.cos(t), 0.0]),
                 0, 1, 0, 2 * math.pi)
print(f"circulation around the unit circle: {circ:.8f}")
print(f"flux of curl F: flat disc {disc:.8f}, hemisphere {hemi:.8f}, paraboloid cap {para:.8f}; 2 pi = {2 * math.pi:.8f}")
```

```output
circulation around the unit circle: 6.28318531
flux of curl F: flat disc 6.28318531, hemisphere 6.28318531, paraboloid cap 6.28318531; 2 pi = 6.28318531
```

The circulation around the unit circle is 2π, and the flux of the curl through the flat disc, the hemisphere and the paraboloid cap is 2π each. On the curved surfaces the x- and y-components of the curl, xz and 1 − yz, contribute through the tilted normals, but their contributions integrate to zero around the symmetric surfaces, leaving the same total. The flat disc made the calculation trivial, 2 × π, which is the practical use of Stokes' theorem: replace a hard surface with an easy one that has the same boundary, or replace the surface integral with a line integral around the edge.

## 4. Conservation laws and flux-form simulations

The divergence theorem is the reason conservation laws take the form they do. If u is the amount of heat per unit volume and q is the heat flux, then for any region the rate of change of the heat inside equals minus the flux out through the boundary: d/dt ∭ u dV = −∯ q · n dS = −∭ div q dV. Since this holds for every region, ∂u/∂t + div q = 0 at every point; with Fourier's law q = −k∇u this becomes the heat equation ∂u/∂t = div(k∇u).

Simulations that copy this structure, by tracking the flux through each face between grid cells and adding it to one cell while subtracting it from the neighbour, conserve the total exactly, whatever the grid. This is the **finite volume method**. Expanding the derivative first, as k u″ + k′u′, and discretising each term separately, gives a scheme that is just as accurate locally but leaks or creates heat, because the fluxes no longer cancel in pairs.

::: math
\[ \frac{\partial u}{\partial t} = \frac{\partial}{\partial x}\Big(k(x)\frac{\partial u}{\partial x}\Big); \qquad \text{flux form: } \frac{du_i}{dt} = \frac{k_{i+\frac12}(u_{i+1} - u_i) - k_{i-\frac12}(u_i - u_{i-1})}{h^2} \]
In code: a rod with conductivity k(x) = 1 + 0.9 sin(3πx), insulated ends (no flux), initial heat concentrated near x = 0.3; integrate to t = 0.2 with the flux form and with the expanded form k u″ + k′u′, 100 cells; report the total heat over time and the final profiles.
:::

Predict before running: with insulated ends, what should happen to the total heat in the rod?

```python type
nc = 100
hx = 1.0 / nc
xc = (np.arange(nc) + 0.5) * hx
xf = np.arange(nc + 1) * hx
kfun = lambda x: 1 + 0.9 * np.sin(3 * np.pi * x)
kprime = lambda x: 0.9 * 3 * np.pi * np.cos(3 * np.pi * x)
kf = kfun(xf)
u0 = np.exp(-((xc - 0.3) / 0.05) ** 2)
def rhs_flux(t, u):
    flux = np.zeros(nc + 1)
    flux[1:-1] = -kf[1:-1] * (u[1:] - u[:-1]) / hx
    return -(flux[1:] - flux[:-1]) / hx
def rhs_expanded(t, u):
    ug = np.concatenate([[u[0]], u, [u[-1]]])
    uxx = (ug[2:] - 2 * ug[1:-1] + ug[:-2]) / hx ** 2
    ux = (ug[2:] - ug[:-2]) / (2 * hx)
    return kfun(xc) * uxx + kprime(xc) * ux
times = [0, 0.02, 0.05, 0.1, 0.2]
sols = {}
for name, rhs in (("flux form", rhs_flux), ("expanded form", rhs_expanded)):
    sols[name] = integrate.solve_ivp(rhs, (0, 0.2), u0, t_eval=times, method="BDF", rtol=1e-8, atol=1e-10)
H0 = u0.sum() * hx
print(pd.DataFrame({"t": times, **{f"total heat, {n}": np.round(s.y.sum(axis=0) * hx / H0, 6) for n, s in sols.items()}}).to_string(index=False))
fig, ax = plt.subplots(figsize=(6, 3.5))
for name, s in sols.items():
    ax.plot(xc, s.y[:, -1], label=f"{name}, t = 0.2")
ax.plot(xc, u0, ":", label="start"); ax.set_xlabel("x"); ax.legend()
plt.show()
```

```output
   t  total heat, flux form  total heat, expanded form
0.00                    1.0                   1.000000
0.02                    1.0                   0.999825
0.05                    1.0                   0.999798
0.10                    1.0                   0.999791
0.20                    1.0                   0.999790
```

With insulated ends, no heat can leave, so the total must stay constant, and the flux-form simulation keeps it at exactly 1 (relative to the start) at every time: each face's flux is added to one cell and subtracted from its neighbour, so the sum telescopes, a discrete divergence theorem. The expanded form, which approximates the same equation equally well at each point, loses about 0.02% of the heat in the first moments, while the steep initial bump crosses regions where k changes quickly, and never gets it back. That is small here, but it is a systematic leak rather than random noise: in a long climate or reservoir simulation with sources, boundaries and sharp fronts, such leaks recur at every step and accumulate, which is why codes that model heat, mass and momentum are almost always written in flux form.

## 5. Magnetic flux with a line integral

A magnetic field can be written as the curl of a **vector potential**, B = ∇ × A. By Stokes' theorem the magnetic flux through any loop, the quantity that Faraday's law says induces a voltage when it changes, is the circulation of A around the loop: Φ = ∬ B · n dS = ∮ A · dr. A one-dimensional integral replaces a two-dimensional one. For a small magnet (a magnetic dipole of moment m along z at the origin), A = m × r/|r|³ and B = (3(m · r̂)r̂ − m)/|r|³; through a ring of radius a at height h, the circulation of A gives Φ = 2πa²/(a² + h²)^{3/2} (in units with μ₀/4π = 1).

::: math
\[ \Phi = \iint_S\mathbf B\cdot\mathbf n\,dS = \oint_C\mathbf A\cdot d\mathbf r, \qquad \text{dipole: } \mathbf A = \frac{\mathbf m\times\mathbf r}{\lVert\mathbf r\rVert^3},\ \Phi(a, h) = \frac{2\pi a^2}{(a^2 + h^2)^{3/2}} \]
In code: for rings of radius 1 at heights 0.5, 1 and 2, compute the flux of B through the flat disc by dblquad, counting function evaluations, and the circulation of A around the ring by quad; compare with the formula; then let the magnet fall from height 2 through the ring (with acceleration 4.9 in these units, slowed as if sliding down a tube) and compute the induced voltage −dΦ/dt from the formula.
:::

Predict before running: as the magnet falls through the ring, does the induced voltage keep the same sign throughout?

```python type
mvec = np.array([0.0, 0.0, 1.0])
def Bfield(p):
    r = np.linalg.norm(p); rhat = p / r
    return (3 * (mvec @ rhat) * rhat - mvec) / r ** 3
def Afield(p):
    return np.cross(mvec, p) / np.linalg.norm(p) ** 3
for hgt in (0.5, 1.0, 2.0):
    calls = {"surface": 0, "line": 0}
    def bz(s, t):
        calls["surface"] += 1
        return Bfield(np.array([s * math.cos(t), s * math.sin(t), hgt]))[2] * s
    def adr(t):
        calls["line"] += 1
        return Afield(np.array([math.cos(t), math.sin(t), hgt])) @ np.array([-math.sin(t), math.cos(t), 0.0])
    surf = integrate.dblquad(bz, 0, 2 * math.pi, 0, 1)[0]
    line = integrate.quad(adr, 0, 2 * math.pi)[0]
    print(f"h = {hgt}: flux of B {surf:.8f} ({calls['surface']} evaluations), circulation of A {line:.8f} ({calls['line']} evaluations), formula {2 * math.pi / (1 + hgt ** 2) ** 1.5:.8f}")
tt = np.linspace(0, 1.6, 801)
z_mag = 2.0 - 2.45 * tt ** 2
Phi = 2 * math.pi / (1 + z_mag ** 2) ** 1.5
emf = -np.gradient(Phi, tt)
print(f"magnet passes the ring at t = {tt[np.argmin(np.abs(z_mag))]:.3f}; largest positive voltage {emf.max():.3f} at t = {tt[emf.argmax()]:.3f}, largest negative {emf.min():.3f} at t = {tt[emf.argmin()]:.3f}")
fig, ax = plt.subplots(figsize=(6, 3.2))
ax.plot(tt, emf); ax.axhline(0, color="0.6", lw=0.8)
ax.set_xlabel("time"); ax.set_ylabel("induced voltage -dPhi/dt")
plt.show()
```

```output
h = 0.5: flux of B 4.49588143 (1323 evaluations), circulation of A 4.49588143 (21 evaluations), formula 4.49588143
h = 1.0: flux of B 2.22144147 (441 evaluations), circulation of A 2.22144147 (21 evaluations), formula 2.22144147
h = 2.0: flux of B 0.56198518 (441 evaluations), circulation of A 0.56198518 (21 evaluations), formula 0.56198518
magnet passes the ring at t = 0.904; largest positive voltage 26.786 at t = 1.016, largest negative -20.848 at t = 0.794
```

The flux of B through the disc and the circulation of A around its edge agree with the formula at every height, but the line integral needs 21 function evaluations where the surface integral needs 441 to 1,323, because it is one-dimensional. As the magnet falls, the flux through the ring rises to its peak as the magnet passes through and then falls, so the induced voltage −dΦ/dt is negative on the approach and positive on the way out, with the larger peak on the way out because the magnet is moving faster then. This two-lobed pulse is exactly what a coil and an oscilloscope record when a magnet is dropped through them, and it is how guitar pickups, bicycle dynamos and induction sensors work.

## Reference: the divergence and Stokes theorems

- Divergence theorem: ∯_S F · n dS = ∭_V div F dV (outward normal).
- Gauss's law for gravity: g(r) = G M(r)/r² for spherical planets; Earth's gravity peaks at the core–mantle boundary.
- Stokes' theorem: ∮_C F · dr = ∬_S (curl F) · n dS, right-hand rule; any surface with the same boundary gives the same flux.
- Conservation law: ∂u/∂t + div q = 0; flux-form (finite volume) schemes conserve totals exactly.
- Magnetic flux Φ = ∮ A · dr; induced voltage −dΦ/dt.
- One pattern: integral of a derivative over a region = integral over its boundary (FTC, Green, Stokes, Gauss).

As a transfer task, use the divergence theorem to compute the volume of a solid from its surface alone, with F = (x, y, z)/3, for a triangulated surface such as an icosahedron, and compare with its known volume. Then use Stokes' theorem to show that the circulation of the wind around the boundary of a weather system equals the total vorticity inside, and estimate it from wind speeds along a circle. The next lesson begins the study of how computers do arithmetic and where it goes wrong: rounding and cancellation.
