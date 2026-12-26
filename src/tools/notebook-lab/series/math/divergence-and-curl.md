# Divergence and curl

Looking at a vector field near a point, two questions matter most. Is the field spreading out from the point, as air does from a fan or water from a spring, or converging into it? And is it swirling around the point, as water does around a drain? The **divergence** measures the first and the **curl** the second. In the plane, for F = (P, Q), div F = ∂P/∂x + ∂Q/∂y and the scalar curl is ∂Q/∂x − ∂P/∂y; in space, div F = ∇ · F and curl F = ∇ × F, a vector whose direction is the axis of the swirl.

The formulas are short, but their meaning comes from limits: divergence is the net outflow through a tiny closed curve divided by the area it encloses, and curl is the circulation around a tiny loop divided by its area. This lesson computes both limits numerically and watches them converge to the formulas, finds fields that swirl with zero curl and flow in straight lines with non-zero curl, shows that divergence controls how areas of fluid grow, checks the identities curl grad = 0 and div curl = 0, uses curl to find the electric current inside a wire from its magnetic field, and splits any field into a swirl-free part and a spread-free part.

Prerequisites: [vector fields](#/notebook-lab?lesson=math-vector-fields), [gradient fields and potentials](#/notebook-lab?lesson=math-gradient-fields-and-potentials) and [building signals from sines](#/notebook-lab?lesson=math-building-signals-from-sines) (for the Fourier modes in section 5). Run the demos in order: the first one imports the libraries the rest use.

## 1. Divergence as outflow per area

Take a small square of side s centred at a point and add up F · n, the component of the field pointing out through each side, times the length of the side: this is the **flux** out of the square. For the left and right sides, the outflow is about [P(x + s/2, y) − P(x − s/2, y)] s ≈ (∂P/∂x) s², and similarly ∂Q/∂y s² for the top and bottom. So flux divided by area tends to ∂P/∂x + ∂Q/∂y as s shrinks. Positive divergence means a source of fluid at that point; negative, a sink.

::: math
\[ \operatorname{div}\mathbf F = \frac{\partial P}{\partial x} + \frac{\partial Q}{\partial y} = \lim_{s\to 0}\frac{1}{s^2}\oint_{\text{square}}\mathbf F\cdot\mathbf n\,ds \]
In code: flux out of squares of side 0.5, 0.1 and 0.02 centred at (1, 2) for F = (x², xy), whose divergence 2x + x = 3x equals 3 there, and for F = (y, −x), whose divergence is 0; each side is sampled at 200 midpoints.
:::

Predict before running: for the rotation field (y, −x), what is the flux out of any square?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import integrate

def flux_square(F, x0, y0, s, n=200):
    t = (np.arange(n) + 0.5) / n * s - s / 2
    ds = s / n
    right = F(x0 + s / 2 + 0 * t, y0 + t)[0].sum()
    left = -F(x0 - s / 2 + 0 * t, y0 + t)[0].sum()
    top = F(x0 + t, y0 + s / 2 + 0 * t)[1].sum()
    bottom = -F(x0 + t, y0 - s / 2 + 0 * t)[1].sum()
    return (right + left + top + bottom) * ds
fields = {"(x^2, xy)": (lambda x, y: (x * x, x * y), 3.0), "(y, -x)": (lambda x, y: (y, -x), 0.0)}
rows = []
for name, (F, div_exact) in fields.items():
    for s in (0.5, 0.1, 0.02):
        fl = flux_square(F, 1.0, 2.0, s)
        rows.append({"field": name, "side": s, "flux": f"{fl:.3e}", "flux / area": round(fl / s ** 2, 6), "div formula": div_exact})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
    field  side      flux  flux / area  div formula
(x^2, xy)  0.50 7.500e-01          3.0          3.0
(x^2, xy)  0.10 3.000e-02          3.0          3.0
(x^2, xy)  0.02 1.200e-03          3.0          3.0
  (y, -x)  0.50 0.000e+00          0.0          0.0
  (y, -x)  0.10 0.000e+00          0.0          0.0
  (y, -x)  0.02 0.000e+00          0.0          0.0
```

For (x², xy) the flux divided by area equals 3 already for the largest square, because this field's components are polynomials of low degree and the midpoint rule along each side integrates them almost exactly, while the flux itself shrinks like s². For the rotation field the flux is zero for every square: the arrows run along the sides as much as through them, and what flows in on one side flows out on the opposite side. Divergence is a density: the flux through a small region is the divergence times its area.

## 2. Curl as circulation per area

The **circulation** around a closed curve is the sum of F · T ds, the component of the field along the curve. Around a small circle of radius r it is approximately (∂Q/∂x − ∂P/∂y) πr², so circulation divided by area tends to the scalar curl. Physically, a tiny paddle wheel placed in the flow spins at half the curl.

This explains two surprises. The vortex field (−y, x)/r² swirls around the origin, yet its curl is zero everywhere else: a paddle wheel carried around a whirlpool does not spin, because the faster flow on its inner side cancels the turning of the path. And the shear flow (y, 0) moves in straight lines, yet has curl −1: a paddle wheel spins, because the top of it is pushed harder than the bottom.

::: math
\[ \operatorname{curl}\mathbf F = \frac{\partial Q}{\partial x} - \frac{\partial P}{\partial y} = \lim_{r\to 0}\frac{1}{\pi r^2}\oint_{|\mathbf x - \mathbf x_0| = r}\mathbf F\cdot\mathbf T\,ds \]
In code: circulation per area on circles of radius 0.5 and 0.01 for the rigid rotation 1.5(−y, x) at (0.7, 0.2), the vortex field at (1, 0), the shear (y, 0) at (0, 0), and the vortex field around the origin itself.
:::

Predict before running: what is the curl of the rigid rotation with angular velocity 1.5?

```python type
def circulation(F, x0, y0, r, n=2000):
    th = 2 * np.pi * (np.arange(n) + 0.5) / n
    x, y = x0 + r * np.cos(th), y0 + r * np.sin(th)
    P, Q = F(x, y)
    return float(np.sum(-P * np.sin(th) + Q * np.cos(th)) * r * 2 * np.pi / n)
rot = lambda x, y: (-1.5 * y, 1.5 * x)
vortex = lambda x, y: (-y / (x * x + y * y), x / (x * x + y * y))
shear = lambda x, y: (y, 0 * x)
cases = [("rigid rotation 1.5", rot, 0.7, 0.2), ("vortex at (1, 0)", vortex, 1.0, 0.0),
         ("shear (y, 0)", shear, 0.0, 0.0), ("vortex around the origin", vortex, 0.0, 0.0)]
rows = []
for name, F, x0, y0 in cases:
    for r in (0.5, 0.01):
        c = circulation(F, x0, y0, r)
        rows.append({"field": name, "radius": r, "circulation": round(c, 6), "circulation / area": round(c / (math.pi * r * r), 4)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
                   field  radius  circulation  circulation / area
      rigid rotation 1.5    0.50     2.356194                 3.0
      rigid rotation 1.5    0.01     0.000942                 3.0
        vortex at (1, 0)    0.50    -0.000000                -0.0
        vortex at (1, 0)    0.01     0.000000                 0.0
            shear (y, 0)    0.50    -0.785398                -1.0
            shear (y, 0)    0.01    -0.000314                -1.0
vortex around the origin    0.50     6.283185                 8.0
vortex around the origin    0.01     6.283185             20000.0
```

The rigid rotation with angular velocity 1.5 has curl 3, twice the angular velocity, at every point and for every radius: curl measures local spin, and the factor 2 is why a paddle wheel spins at half the curl. The vortex field has zero circulation around a circle at (1, 0), even though everything there is moving around the origin; and the shear has curl −1 (clockwise spin) although its flow lines are straight. Around the origin the vortex field's circulation is 2π for every radius, so circulation per area grows without bound as r shrinks: all of the vortex's curl is concentrated at the single point at its centre, like a point mass.

::: challenge Circulation around a circle [medium]
Write `circ(F, x0, y0, r, n)` returning the circulation of F (a function of arrays x, y returning (P, Q)) around the circle of radius r centred at (x0, y0), traversed anticlockwise, using n midpoints in angle. The unit tangent at angle θ is (−sin θ, cos θ).
```python starter
def circ(F, x0, y0, r, n):
    th = 2 * np.pi * (np.arange(n) + 0.5) / n
    P, Q = F(x0 + r * np.cos(th), y0 + r * np.sin(th))
    return float(np.sum(P * np.cos(th) + Q * np.sin(th)) * r * 2 * np.pi / n)
```
```python solution
def circ(F, x0, y0, r, n):
    th = 2 * np.pi * (np.arange(n) + 0.5) / n
    P, Q = F(x0 + r * np.cos(th), y0 + r * np.sin(th))
    return float(np.sum(-P * np.sin(th) + Q * np.cos(th)) * r * 2 * np.pi / n)
```
```python test
assert abs(circ(lambda x, y: (-y, x), 0.0, 0.0, 2.0, 400) - 8 * np.pi) < 1e-9, "Rotation (-y, x): curl 2, area 4 pi."
assert abs(circ(lambda x, y: (x, y), 1.0, 1.0, 1.0, 400)) < 1e-9, "A source has no circulation."
assert abs(circ(lambda x, y: (y * y, x * x), 0.5, -0.5, 0.01, 400) / (np.pi * 1e-4) - (1.0 + 1.0)) < 1e-4, "Curl 2x - 2y = 2 at (0.5, -0.5)."
"SUCCESS: You measured circulation."
```
Hint: The source test passes with the starter because it measures outflow, not circulation: dot with the tangent, not the normal.
:::

## 3. Divergence controls how areas grow

Carry a small blob of fluid along a flow for a short time. Its area changes at the rate ∬ div F dA over the blob, because the boundary of the blob moves outward with normal speed F · n, and the total outflow is the flux. So a flow with div F = 0, called **incompressible**, preserves area exactly, however much it stretches and folds the blob. Water is nearly incompressible, so its velocity field has nearly zero divergence. A flow with constant divergence c multiplies all areas by e^{ct}.

Incompressible flows in the plane come from a **stream function** ψ, with u = ∂ψ/∂y and v = −∂ψ/∂x: their divergence ψ_yx − ψ_xy is zero automatically, and the flow lines are the level curves of ψ.

::: math
\[ \frac{d}{dt}\,\mathrm{Area}(\Omega_t) = \iint_{\Omega_t}\operatorname{div}\mathbf F\,dA; \qquad \mathbf F = (\psi_y, -\psi_x) \implies \operatorname{div}\mathbf F = 0 \]
In code: a circular blob of radius 0.3 at (1, 0.5), represented by 600 boundary points, carried for 3 time units by the cellular flow with ψ = sin x sin y and by the expanding flow (x, 0.5y) with divergence 1.5; report the shoelace area and its prediction, and plot the blob's shape.
:::

Predict before running: after 3 time units in the expanding flow, by what factor will the blob's area have grown?

```python type
def shoelace(x, y):
    return 0.5 * abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1)))
th = np.linspace(0, 2 * np.pi, 600, endpoint=False)
bx, by = 1.0 + 0.3 * np.cos(th), 0.5 + 0.3 * np.sin(th)
A0 = shoelace(bx, by)
cell = lambda x, y: (np.sin(x) * np.cos(y), -np.cos(x) * np.sin(y))
expand = lambda x, y: (x, 0.5 * y)
fig, ax = plt.subplots(1, 2, figsize=(9, 4))
for k, (name, F) in enumerate((("cellular, div 0", cell), ("expanding, div 1.5", expand))):
    def rhs(t, s):
        u, v = F(s[:600], s[600:])
        return np.concatenate([u, v])
    sol = integrate.solve_ivp(rhs, (0, 3), np.concatenate([bx, by]), t_eval=[0, 1, 2, 3], rtol=1e-9, atol=1e-11)
    for j, t in enumerate(sol.t):
        x, y = sol.y[:600, j], sol.y[600:, j]
        A = shoelace(x, y)
        pred = A0 if k == 0 else A0 * math.exp(1.5 * t)
        print(f"{name}, t = {t:.0f}: area {A:.6f}, predicted {pred:.6f}")
        ax[k].plot(np.append(x, x[0]), np.append(y, y[0]))
    ax[k].set_title(name); ax[k].set_aspect("equal")
plt.show()
```

```output
cellular, div 0, t = 0: area 0.282738, predicted 0.282738
cellular, div 0, t = 1: area 0.282738, predicted 0.282738
cellular, div 0, t = 2: area 0.282738, predicted 0.282738
cellular, div 0, t = 3: area 0.282736, predicted 0.282738
expanding, div 1.5, t = 0: area 0.282738, predicted 0.282738
expanding, div 1.5, t = 1: area 1.267145, predicted 1.267145
expanding, div 1.5, t = 2: area 5.678948, predicted 5.678948
expanding, div 1.5, t = 3: area 25.451279, predicted 25.451279
```

In the cellular flow the blob is stretched and bent around the cell, but its area stays at 0.2827 (π × 0.3²) to about five decimal places, the small deviation coming from representing a stretched boundary with 600 points. In the expanding flow the area grows by e^{1.5} ≈ 4.48 each time unit, reaching e^{4.5} ≈ 90 times its original size by t = 3, exactly as the divergence predicts. This is the two-dimensional case of **Liouville's theorem**: flows with zero divergence preserve volume, which in mechanics means the flow of a Hamiltonian system preserves volume in phase space.

## 4. Two identities and the current in a wire

In three dimensions, the curl of F = (P, Q, R) is the vector (R_y − Q_z, P_z − R_x, Q_x − P_y). Because mixed partial derivatives are equal, two identities always hold: **curl grad φ = 0** (gradient fields do not swirl, as in the last lesson) and **div curl A = 0** (a curl field has no sources). These are not just algebra: div curl = 0 says that magnetic fields, which are curls of a vector potential, have no isolated north or south poles.

Maxwell's equations connect curl to physics directly. For steady currents, curl B = μ₀J: the magnetic field swirls around electric current, and the curl at each point is the current density there. For a thick wire of radius a carrying uniform current, B is proportional to r inside and to 1/r outside. In units where μ₀I/(2π) = 1 and a = 1, B = (−y, x) inside and (−y, x)/r² outside, so the curl should equal 2 inside the wire (the current density) and 0 outside.

::: math
\[ \nabla\times\nabla\varphi = \mathbf 0, \qquad \nabla\cdot(\nabla\times\mathbf A) = 0; \qquad \nabla\times\mathbf B = \mu_0\mathbf J \]
In code: on a 3D grid with spacing 0.02, compute curl grad φ for φ = sin x · y² e^z and div curl A for A = (yz², x²z, sin xy) with np.gradient, and report the largest values compared with the size of the fields; then compute the scalar curl and divergence of the wire's B field on a 2D grid and average them inside, outside and near the edge.
:::

Predict before running: what is the curl of the magnetic field outside the wire?

```python type
hg = 0.02
ax3 = np.arange(-1, 1 + hg / 2, hg)
X, Y, Z = np.meshgrid(ax3, ax3, ax3, indexing="ij")
def grad3(f):
    return np.gradient(f, hg, hg, hg)
def curl3(A):
    Ax, Ay, Az = A
    dAx, dAy, dAz = grad3(Ax), grad3(Ay), grad3(Az)
    return dAz[1] - dAy[2], dAx[2] - dAz[0], dAy[0] - dAx[1]
inner = (slice(3, -3),) * 3
g = grad3(np.sin(X) * Y ** 2 * np.exp(Z))
cg = curl3(g)
print(f"curl grad phi: largest component {max(np.abs(c[inner]).max() for c in cg):.2e} (largest |grad phi| {np.max(np.abs(g[0])):.2f})")
A = (Y * Z ** 2, X ** 2 * Z, np.sin(X * Y))
cA = curl3(A)
dc = sum(grad3(cA[i])[i] for i in range(3))
print(f"div curl A: largest value {np.abs(dc[inner]).max():.2e} (largest |curl A| {np.max(np.abs(cA[0])):.2f})")
h2 = 0.01
g2 = np.arange(-2, 2 + h2 / 2, h2)
X2, Y2 = np.meshgrid(g2, g2, indexing="ij")
r2 = X2 ** 2 + Y2 ** 2
Bx = np.where(r2 < 1, -Y2, -Y2 / r2)
By = np.where(r2 < 1, X2, X2 / r2)
curl2 = np.gradient(By, h2, axis=0) - np.gradient(Bx, h2, axis=1)
div2 = np.gradient(Bx, h2, axis=0) + np.gradient(By, h2, axis=1)
r = np.sqrt(r2)
for name, mask in (("inside (r < 0.95)", r < 0.95), ("outside (1.05 < r < 1.9)", (r > 1.05) & (r < 1.9)), ("near the edge", np.abs(r - 1) < 0.01)):
    print(f"wire, {name}: mean curl {curl2[mask].mean():.4f}, mean |div| {np.abs(div2[mask]).mean():.2e}")
```

```output
curl grad phi: largest component 1.60e-14 (largest |grad phi| 2.72)
div curl A: largest value 2.49e-14 (largest |curl A| 2.00)
wire, inside (r < 0.95): mean curl 2.0000, mean |div| 0.00e+00
wire, outside (1.05 < r < 1.9): mean curl -0.0000, mean |div| 3.20e-05
wire, near the edge: mean curl 1.0524, mean |div| 6.23e-02
```

Both identities hold on the grid to rounding error, around 10⁻¹⁴ against fields of size 2 to 3. That is not luck: central differences along different axes commute with each other exactly as partial derivatives do, so the discrete versions of curl grad and div curl cancel term by term, even though each derivative on its own is only approximate. For the wire, the curl of B is 2 inside, exactly the current density in these units, and 0 outside, where no current flows even though the field still circles the wire. Near the edge the finite differences straddle the jump in the field's derivative, so the average, 1.05, lies between. The divergence is essentially zero everywhere: magnetic field lines have no beginning or end. Measuring B around a conductor and taking its curl is how the current distribution inside it can be inferred.

## 5. Splitting a field into spreading and swirling parts

The **Helmholtz decomposition** says that a field which decays far away or is periodic can be written as F = ∇φ + G, with ∇φ curl-free and G divergence-free. On a periodic grid the split is a few lines with the Fourier transform: each Fourier mode of F is a vector F̂(k) times e^{ik·x}; its part along k is the gradient part, and its part perpendicular to k is the divergence-free part, because the divergence of a mode is ik · F̂.

This is used in weather and ocean models to separate the rotational flow (large slow eddies) from the divergent flow (convergence and uplift), and in fluid simulations to make a velocity field incompressible at every step.

::: math
\[ \mathbf F = \nabla\varphi + \mathbf G,\quad \nabla\times\nabla\varphi = 0,\ \nabla\cdot\mathbf G = 0; \qquad \widehat{\nabla\varphi}(\mathbf k) = \frac{\mathbf k\,(\mathbf k\cdot\hat{\mathbf F}(\mathbf k))}{\lVert\mathbf k\rVert^2} \]
In code: on a 64 × 64 periodic grid of [0, 2π)², build F = ∇φ + (ψ_y, −ψ_x) with φ = cos(x + 2y) and ψ = sin 2x cos y; split it with the FFT and compare each part with the truth; then add noise of size 0.3 to F and check how much of the noise each part absorbs.
:::

Predict before running: when random noise is added to F, will the noise end up in the gradient part, the divergence-free part, or both?

```python type
n = 64
xs = 2 * np.pi * np.arange(n) / n
XX, YY = np.meshgrid(xs, xs, indexing="ij")
grad_true = (-np.sin(XX + 2 * YY), -2 * np.sin(XX + 2 * YY))
rot_true = (-np.sin(2 * XX) * np.sin(YY), -2 * np.cos(2 * XX) * np.cos(YY))
k = np.fft.fftfreq(n, d=1 / n)
KX, KY = np.meshgrid(k, k, indexing="ij")
K2 = KX ** 2 + KY ** 2
K2[0, 0] = 1.0
def helmholtz(Fx, Fy):
    fx, fy = np.fft.fft2(Fx), np.fft.fft2(Fy)
    dot = (KX * fx + KY * fy) / K2
    gx, gy = np.real(np.fft.ifft2(KX * dot)), np.real(np.fft.ifft2(KY * dot))
    return (gx, gy), (Fx - gx, Fy - gy)
Fx, Fy = grad_true[0] + rot_true[0], grad_true[1] + rot_true[1]
(gx, gy), (rx, ry) = helmholtz(Fx, Fy)
err = lambda a, b: np.max(np.hypot(a[0] - b[0], a[1] - b[1]))
print(f"clean field: gradient part error {err((gx, gy), grad_true):.2e}, divergence-free part error {err((rx, ry), rot_true):.2e}")
noise = np.random.default_rng(217).normal(0, 0.3, (2, n, n))
(gx2, gy2), (rx2, ry2) = helmholtz(Fx + noise[0], Fy + noise[1])
ng = np.mean((gx2 - grad_true[0]) ** 2 + (gy2 - grad_true[1]) ** 2)
nr = np.mean((rx2 - rot_true[0]) ** 2 + (ry2 - rot_true[1]) ** 2)
print(f"noisy field: noise power {np.mean(noise ** 2) * 2:.4f}; in the gradient part {ng:.4f}, in the divergence-free part {nr:.4f}")
```

```output
clean field: gradient part error 4.11e-15, divergence-free part error 4.11e-15
noisy field: noise power 0.1781; in the gradient part 0.0874, in the divergence-free part 0.0888
```

For the clean field the FFT split recovers the gradient part and the divergence-free part to rounding error, because both are combinations of a few Fourier modes and the projection separates each mode exactly. Random noise has no preference for direction, so for each wave vector k half of its power lies along k and half perpendicular to it: the noise splits about equally between the two parts. Knowing which part a physical process should produce, for example that an incompressible flow has no gradient part, lets a model throw away the half of the noise that lies in the wrong part.

## Reference: divergence and curl

- div F = P_x + Q_y = flux per area; curl F = Q_x − P_y = circulation per area (3D: ∇ · F and ∇ × F).
- Rigid rotation with angular velocity ω has curl 2ω; the vortex (−y, x)/r² has zero curl away from the origin; the shear (y, 0) has curl −1.
- d(Area)/dt = ∬ div F dA; div F = 0 (incompressible) preserves area; stream function F = (ψ_y, −ψ_x).
- curl grad = 0, div curl = 0; curl B = μ₀J inside a conductor.
- Helmholtz: F = ∇φ + G; on a periodic grid project each Fourier mode along and across k.

As a transfer task, compute the divergence and curl of the velocity field of the ideal flow past a cylinder from the lesson on vector fields, numerically on a grid, and confirm that it is both divergence-free and curl-free outside the cylinder (it is the gradient of a potential that satisfies Laplace's equation). Then explain why adding the vortex for the spinning cylinder keeps both properties. The next lesson defines the work done along a curve properly: line integrals and work.
