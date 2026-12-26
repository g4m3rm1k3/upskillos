# The multivariable chain rule and computational graphs

Real quantities depend on other quantities that depend on others in turn. The temperature a drone measures depends on its position, which depends on time. A neural network's loss depends on its outputs, which depend on hidden values, which depend on millions of weights. The **chain rule** says how a change at the bottom of such a chain propagates to the top: through each route, multiply the rates of change along the way, then add the contributions of all routes.

For one variable, (f ∘ g)' = f'(g) g'. With several variables there are several routes, and the rule becomes a sum: if z = f(x, y) with x and y both depending on t, then dz/dt = f_x dx/dt + f_y dy/dt. This lesson applies that rule along paths and through changes of coordinates. It then organises a whole computation as a **computational graph** and evaluates the chain rule mechanically in the two ways computers do: **forward mode** (dual numbers), which carries derivatives along with values, and **reverse mode** (back-propagation), which gets the gradient with respect to every input in one backward sweep. Reverse mode is the algorithm that trains neural networks.

Prerequisites: [directional derivatives and tangent planes](#/notebook-lab?lesson=math-directional-derivatives), [partial derivatives in depth](#/notebook-lab?lesson=math-partial-derivatives) and [derivative rules](#/notebook-lab?lesson=math-derivative-rules). Run the demos in order: the first one imports the libraries the rest use.

## 1. Rates along a path

A drone flies along a path (x(t), y(t)) through air whose temperature is T(x, y). The temperature it records changes for two reasons at once: it moves in x and it moves in y. The chain rule adds the two contributions: dT/dt = T_x x'(t) + T_y y'(t) = ∇T · r'(t). That is the directional derivative of T along the direction of travel, multiplied by the speed. Flying along a contour of T, the reading stays constant whatever the speed; flying up the gradient, it changes fastest.

::: math
\[ \frac{d}{dt}T\big(x(t), y(t)\big) = \frac{\partial T}{\partial x}\frac{dx}{dt} + \frac{\partial T}{\partial y}\frac{dy}{dt} = \nabla T\cdot \mathbf r'(t) \]
In code: T(x, y) = 20 + 8 e^{−((x−2)² + (y−1)²)/4} − 0.5 y (a warm spot and a cooling with height); the drone flies the ellipse x = 3 cos t, y = 2 sin t; compare the chain-rule rate with a finite difference of the recorded temperature, and find when the reading changes fastest.
:::

Predict before running: is the reading changing fastest where the drone passes closest to the warm spot?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

def T(x, y):
    return 20 + 8 * np.exp(-((x - 2) ** 2 + (y - 1) ** 2) / 4) - 0.5 * y
def grad_T(x, y):
    e = 8 * np.exp(-((x - 2) ** 2 + (y - 1) ** 2) / 4)
    return np.array([-e * (x - 2) / 2, -e * (y - 1) / 2 - 0.5])
def path(t):
    return 3 * np.cos(t), 2 * np.sin(t)
def velocity(t):
    return np.array([-3 * np.sin(t), 2 * np.cos(t)])
ts = np.linspace(0, 2 * np.pi, 721)
chain = np.array([grad_T(*path(t)) @ velocity(t) for t in ts])
h = 1e-5
fd = np.array([(T(*path(t + h)) - T(*path(t - h))) / (2 * h) for t in ts])
print(f"largest difference between chain rule and finite difference: {np.max(np.abs(chain - fd)):.2e}")
i_max = np.argmax(np.abs(chain))
dist = np.hypot(3 * np.cos(ts) - 2, 2 * np.sin(ts) - 1)
i_close = np.argmin(dist)
print(f"fastest change at t = {ts[i_max]:.3f} ({chain[i_max]:+.3f} degrees per unit time), position ({3 * math.cos(ts[i_max]):.2f}, {2 * math.sin(ts[i_max]):.2f})")
print(f"closest approach to the warm spot at t = {ts[i_close]:.3f}: rate there {chain[i_close]:+.4f}")
fig, ax = plt.subplots(1, 2, figsize=(10, 3.5))
ax[0].plot(ts, T(*path(ts)))
ax[0].set_xlabel("t"); ax[0].set_ylabel("recorded temperature")
ax[1].plot(ts, chain)
ax[1].axvline(ts[i_close], color="k", linestyle="--")
ax[1].set_xlabel("t"); ax[1].set_ylabel("dT/dt")
plt.show()
```

```output
largest difference between chain rule and finite difference: 1.39e-09
fastest change at t = 1.283 (-9.196 degrees per unit time), position (0.85, 1.92)
closest approach to the warm spot at t = 0.724: rate there -0.7353
```

The chain-rule rate agrees with the finite difference of the recorded temperature to within rounding error at every point of the flight. The rate is *not* largest at the closest approach: there it is only about −0.7 degrees per unit time, against a maximum of about 9.2, because near the closest approach the reading is near its peak and the drone is flying roughly along a contour of the warm spot. The fastest change comes on the approach and departure, where the drone crosses the contours most directly and quickly. The chain rule separates the two ingredients, how steep the field is in the direction of travel and how fast the drone moves.

::: challenge Rate along a path [easy]
Write `rate_along(grad, velocity)` returning dT/dt given the gradient of T at the current point and the path's velocity vector (both length-2 or longer sequences), using the multivariable chain rule.
```python starter
def rate_along(grad, velocity):
    return float(np.linalg.norm(grad) * np.linalg.norm(velocity))
```
```python solution
def rate_along(grad, velocity):
    return float(np.dot(grad, velocity))
```
```python test
assert abs(rate_along([2.0, -1.0], [3.0, 4.0]) - 2.0) < 1e-12, "2*3 + (-1)*4."
assert abs(rate_along([1.0, 0.0], [0.0, 5.0])) < 1e-12, "Moving along a contour: no change."
assert abs(rate_along(grad_T(*path(1.0)), velocity(1.0)) - (T(*path(1.0 + 1e-6)) - T(*path(1.0 - 1e-6))) / 2e-6) < 1e-6, "Matches the drone's recorded rate at t = 1."
"SUCCESS: You applied the chain rule along a path."
```
Hint: The rate is the dot product of the gradient and the velocity.
:::

## 2. Changing coordinates

The chain rule converts derivatives between coordinate systems. In polar coordinates x = r cos θ, y = r sin θ, a function u(x, y) becomes a function of r and θ, and ∂u/∂r = u_x cos θ + u_y sin θ, ∂u/∂θ = −u_x r sin θ + u_y r cos θ. Applying the chain rule twice converts second derivatives as well, and gives the polar form of the **Laplacian**, u_xx + u_yy = u_rr + u_r / r + u_θθ / r², which appears in the equations of heat flow, electrostatics and vibrating drumheads on circular domains.

Rather than trust the algebra, the demo evaluates both sides numerically for a function with no special symmetry.

::: math
\[ \frac{\partial u}{\partial r} = u_x\cos\theta + u_y\sin\theta, \quad \frac{\partial u}{\partial\theta} = r(-u_x\sin\theta + u_y\cos\theta); \qquad u_{xx} + u_{yy} = u_{rr} + \frac{1}{r}u_r + \frac{1}{r^2}u_{\theta\theta} \]
In code: u(x, y) = x³y − e^{x} cos y; at (r, θ) = (1.5, 0.7), compute ∂u/∂r and ∂u/∂θ by the chain rule and by differencing u(r cos θ, r sin θ) directly; compute the Laplacian in Cartesian and polar form by second differences.
:::

Predict before running: is the Laplacian of x³y − eˣ cos y simpler than it looks?

```python type
def u(x, y):
    return x ** 3 * y - np.exp(x) * np.cos(y)
def u_polar(r, th):
    return u(r * np.cos(th), r * np.sin(th))
r0, th0 = 1.5, 0.7
x0, y0 = r0 * math.cos(th0), r0 * math.sin(th0)
hh = 1e-5
ux = (u(x0 + hh, y0) - u(x0 - hh, y0)) / (2 * hh)
uy = (u(x0, y0 + hh) - u(x0, y0 - hh)) / (2 * hh)
print(f"du/dr: chain rule {ux * math.cos(th0) + uy * math.sin(th0):.6f}, direct {(u_polar(r0 + hh, th0) - u_polar(r0 - hh, th0)) / (2 * hh):.6f}")
print(f"du/dtheta: chain rule {r0 * (-ux * math.sin(th0) + uy * math.cos(th0)):.6f}, direct {(u_polar(r0, th0 + hh) - u_polar(r0, th0 - hh)) / (2 * hh):.6f}")
h2 = 1e-4
uxx = (u(x0 + h2, y0) - 2 * u(x0, y0) + u(x0 - h2, y0)) / h2 ** 2
uyy = (u(x0, y0 + h2) - 2 * u(x0, y0) + u(x0, y0 - h2)) / h2 ** 2
ur = (u_polar(r0 + h2, th0) - u_polar(r0 - h2, th0)) / (2 * h2)
urr = (u_polar(r0 + h2, th0) - 2 * u_polar(r0, th0) + u_polar(r0 - h2, th0)) / h2 ** 2
utt = (u_polar(r0, th0 + h2) - 2 * u_polar(r0, th0) + u_polar(r0, th0 - h2)) / h2 ** 2
print(f"Laplacian: Cartesian {uxx + uyy:.5f}, polar {urr + ur / r0 + utt / r0 ** 2:.5f}, exact 6xy = {6 * x0 * y0:.5f}")
```

```output
du/dr: chain rule 4.191606, direct 4.191606
du/dtheta: chain rule 2.748031, direct 2.748031
Laplacian: Cartesian 6.65179, polar 6.65179, exact 6xy = 6.65179
```

The chain-rule expressions for ∂u/∂r and ∂u/∂θ agree with direct differentiation of the composed function to six decimal places. The Laplacian computed in Cartesian and in polar coordinates agree to the accuracy of second differences, and both equal 6xy: the eˣ cos y part has zero Laplacian (it is a **harmonic function**, the real part of the complex exponential), so only the x³y term contributes. The polar formula is what lets problems with circular symmetry, like the temperature in a round plate, be separated into a radial and an angular part.

## 3. Forward mode: dual numbers

Any formula a computer evaluates is a sequence of elementary operations: additions, multiplications, sines, exponentials. Drawing each intermediate result as a node, with arrows from the inputs of each operation, gives a **computational graph**. The chain rule says the derivative of the output is built from the local derivatives of each elementary operation.

**Forward-mode automatic differentiation** carries, alongside each value v, its derivative v' with respect to one chosen input. Every operation updates both: for a product, (uv)' = u'v + uv'; for sin u, the derivative is cos(u) u'. A neat way to package this is the **dual number** v + v'ε with ε² = 0: arithmetic on dual numbers performs exactly these rules automatically. The result is exact to rounding, unlike finite differences, with no step size to choose.

::: math
\[ (a + a'\varepsilon)(b + b'\varepsilon) = ab + (a'b + ab')\varepsilon, \quad \varepsilon^2 = 0; \qquad f(a + a'\varepsilon) = f(a) + f'(a)\,a'\,\varepsilon \]
In code: a Dual class with +, −, ×, ÷, powers and sin, exp, log; differentiate f(x) = x² sin(x)/(1 + eˣ) + log(x) at x = 1.3 by seeding x' = 1; compare with the exact derivative and with finite differences at several step sizes.
:::

Predict before running: which will be more accurate, the dual number result or the best finite difference?

```python type
class Dual:
    def __init__(self, val, der=0.0):
        self.val, self.der = val, der
    @staticmethod
    def lift(o):
        return o if isinstance(o, Dual) else Dual(o, 0.0)
    def __add__(self, o):
        o = Dual.lift(o); return Dual(self.val + o.val, self.der + o.der)
    __radd__ = __add__
    def __sub__(self, o):
        o = Dual.lift(o); return Dual(self.val - o.val, self.der - o.der)
    def __rsub__(self, o):
        return Dual.lift(o) - self
    def __mul__(self, o):
        o = Dual.lift(o); return Dual(self.val * o.val, self.der * o.val + self.val * o.der)
    __rmul__ = __mul__
    def __truediv__(self, o):
        o = Dual.lift(o); return Dual(self.val / o.val, (self.der * o.val - self.val * o.der) / o.val ** 2)
    def __rtruediv__(self, o):
        return Dual.lift(o) / self
    def __pow__(self, n):
        return Dual(self.val ** n, n * self.val ** (n - 1) * self.der)
def dsin(a): return Dual(math.sin(a.val), math.cos(a.val) * a.der)
def dexp(a): return Dual(math.exp(a.val), math.exp(a.val) * a.der)
def dlog(a): return Dual(math.log(a.val), a.der / a.val)
def f_dual(x):
    return x ** 2 * dsin(x) / (1 + dexp(x)) + dlog(x)
def f_float(x):
    return x ** 2 * math.sin(x) / (1 + math.exp(x)) + math.log(x)
def f_exact_deriv(x):
    num, den = x ** 2 * math.sin(x), 1 + math.exp(x)
    dnum = 2 * x * math.sin(x) + x ** 2 * math.cos(x)
    return (dnum * den - num * math.exp(x)) / den ** 2 + 1 / x
xv = 1.3
d = f_dual(Dual(xv, 1.0))
print(f"value {d.val:.15f}; dual-number derivative {d.der:.15f}; exact {f_exact_deriv(xv):.15f}")
for hstep in (1e-2, 1e-5, 1e-8, 1e-11):
    fdv = (f_float(xv + hstep) - f_float(xv - hstep)) / (2 * hstep)
    print(f"central difference, h = {hstep:.0e}: {fdv:.15f}, error {abs(fdv - f_exact_deriv(xv)):.1e}")
```

```output
value 0.611113433619200; dual-number derivative 1.128526881189383; exact 1.128526881189383
central difference, h = 1e-02: 1.128519395170174, error 7.5e-06
central difference, h = 1e-05: 1.128526881200020, error 1.1e-11
central difference, h = 1e-08: 1.128526871951863, error 9.2e-09
central difference, h = 1e-11: 1.128536153416348, error 9.3e-06
```

The dual-number derivative matches the exact derivative to every printed digit, up to the last bit of rounding. Central differences are limited from both sides: a large step suffers truncation error, a tiny step suffers cancellation, as the two nearly equal function values lose their significant digits, and even the best of these steps gives about eleven correct digits, with the error rising again on either side. Forward mode needs no step size and loses nothing to cancellation, because it never subtracts nearby function values: it propagates exact local derivatives through the graph. Its cost is one extra derivative for each value, per input variable: to get a gradient with respect to n inputs, forward mode must be run n times, once seeded for each input.

::: challenge Dual numbers for cosine and square root [medium]
Write `dcos(a)` and `dsqrt(a)` that take a `Dual` and return a `Dual` with the correct value and derivative (d/dx cos u = −sin(u)·u′, d/dx √u = u′ / (2√u)).
```python starter
def dcos(a):
    return Dual(math.cos(a.val), a.der)

def dsqrt(a):
    return Dual(math.sqrt(a.val), a.der)
```
```python solution
def dcos(a):
    return Dual(math.cos(a.val), -math.sin(a.val) * a.der)

def dsqrt(a):
    r = math.sqrt(a.val)
    return Dual(r, a.der / (2 * r))
```
```python test
_c = dcos(Dual(0.5, 1.0))
assert abs(_c.val - math.cos(0.5)) < 1e-15 and abs(_c.der + math.sin(0.5)) < 1e-15, "cos and its derivative."
_s = dsqrt(Dual(9.0, 1.0))
assert abs(_s.val - 3.0) < 1e-15 and abs(_s.der - 1 / 6) < 1e-15, "sqrt at 9."
_x = Dual(0.7, 1.0)
_g = dsqrt(1 + dcos(_x) ** 2)
_exact = -math.cos(0.7) * math.sin(0.7) / math.sqrt(1 + math.cos(0.7) ** 2)
assert abs(_g.der - _exact) < 1e-14, "Composed through the chain rule automatically."
"SUCCESS: You extended forward-mode differentiation."
```
Hint: Multiply the outer function's derivative, evaluated at a.val, by a.der.
:::

## 4. Reverse mode: back-propagation

For a function of many inputs and one output, such as a loss with a million weights, forward mode would need a million passes. **Reverse mode** runs the chain rule the other way. A forward pass computes and records every intermediate value. Then a backward pass starts from the output with ∂out/∂out = 1 and, visiting the nodes in reverse order, passes each node's **adjoint** ∂out/∂node back to its inputs, multiplied by the local derivative. Where a node feeds several later nodes, the contributions add, which is the "sum over routes" of the multivariable chain rule. One backward pass gives the derivative of the output with respect to *every* input, at a cost of a small multiple of one function evaluation.

The demo builds a minimal reverse-mode engine: each `Var` records its parents and local derivatives, and `backward` visits the graph in reverse topological order.

::: math
\[ \bar v = \frac{\partial\,\text{out}}{\partial v} = \sum_{w \,\in\, \text{children}(v)} \bar w\,\frac{\partial w}{\partial v}, \qquad \bar{\text{out}} = 1 \]
In code: a Var class supporting +, ×, sin, exp and tanh, recording local derivatives; compute f(x₁, …, x₅) = tanh(Σ xᵢ xᵢ₊₁) + Σ sin(xᵢ) e^{−xᵢ²}; one backward pass gives all five partial derivatives, compared with finite differences; count the operations in the graph.
:::

Predict before running: how many backward passes are needed to get all five partial derivatives?

```python type
class Var:
    def __init__(self, val, parents=()):
        self.val, self.parents, self.grad = val, parents, 0.0
    def __add__(self, o):
        o = o if isinstance(o, Var) else Var(o)
        return Var(self.val + o.val, ((self, 1.0), (o, 1.0)))
    __radd__ = __add__
    def __mul__(self, o):
        o = o if isinstance(o, Var) else Var(o)
        return Var(self.val * o.val, ((self, o.val), (o, self.val)))
    __rmul__ = __mul__
    def __neg__(self):
        return self * -1.0
def vsin(a): return Var(math.sin(a.val), ((a, math.cos(a.val)),))
def vexp(a): return Var(math.exp(a.val), ((a, math.exp(a.val)),))
def vtanh(a):
    t = math.tanh(a.val)
    return Var(t, ((a, 1 - t * t),))
def backward(out):
    order, seen = [], set()
    def visit(v):
        if id(v) not in seen:
            seen.add(id(v))
            for p, _ in v.parents:
                visit(p)
            order.append(v)
    visit(out)
    out.grad = 1.0
    for v in reversed(order):
        for p, local in v.parents:
            p.grad += v.grad * local
    return len(order)
def f_graph(xs):
    s = 0.0
    for a, b in zip(xs, xs[1:]):
        s = s + a * b
    total = vtanh(s)
    for a in xs:
        total = total + vsin(a) * vexp(-(a * a))
    return total
def f_plain(v):
    return math.tanh(sum(a * b for a, b in zip(v, v[1:]))) + sum(math.sin(a) * math.exp(-a * a) for a in v)
x_in = [0.3, -0.8, 1.1, 0.5, -0.2]
xs = [Var(v) for v in x_in]
out = f_graph(xs)
n_nodes = backward(out)
fd = []
for i in range(5):
    e = [0.0] * 5; e[i] = 1e-6
    fd.append((f_plain([a + b for a, b in zip(x_in, e)]) - f_plain([a - b for a, b in zip(x_in, e)])) / 2e-6)
print(f"output {out.val:.10f}; graph has {n_nodes} nodes")
print("reverse mode :", [round(x.grad, 8) for x in xs])
print("finite diff  :", [round(v, 8) for v in fd])
```

```output
output -0.2448979821; graph has 50 nodes
reverse mode : [0.1848219, 0.68307583, -0.64674077, 0.90210368, 1.19418513]
finite diff  : [0.1848219, 0.68307583, -0.64674077, 0.90210368, 1.19418513]
```

One backward pass produces all five partial derivatives, and they agree with finite differences to the accuracy of the differences. The graph for this small function already has dozens of nodes, each an elementary operation with a known local derivative; the backward pass visits each once. Each input appears in several places (in two products and in its own sine and exponential terms), and the engine adds the contributions arriving along each route automatically. This is how libraries such as PyTorch and JAX compute gradients: they record the graph as the code runs, and back-propagate.

## 5. Back-propagation through matrices

Neural networks apply the same rule to whole arrays at once. For a layer h = tanh(W x + b), followed by an output ŷ = v · h and a squared-error loss L = ½(ŷ − y)², the backward pass is a short sequence of matrix operations: the adjoint of ŷ is ŷ − y; the adjoint of h is that times v; passing through tanh multiplies elementwise by 1 − h²; and the gradient with respect to W is the outer product of that adjoint with the input x. Each line is the chain rule, written for vectors.

Hand-written backward passes are easy to get wrong, so they are always checked against finite differences, as the previous lesson's random-direction gradient check did. The demo also times forward-mode against reverse-mode cost by counting function evaluations.

::: math
\[ \bar{\hat y} = \hat y - y, \quad \bar h = \bar{\hat y}\,v, \quad \bar z = \bar h \odot (1 - h^2), \quad \frac{\partial L}{\partial W} = \bar z\,x^{\mathsf T}, \quad \frac{\partial L}{\partial b} = \bar z, \quad \frac{\partial L}{\partial v} = \bar{\hat y}\,h \]
In code: a network with 4 inputs and 6 hidden units (36 parameters); compute the loss and the gradient by the backward pass above for one example; compare every component with central differences (which needs 72 forward passes) and report the largest relative discrepancy.
:::

Predict before running: how many forward evaluations does a finite-difference gradient of all 36 parameters need, compared with one backward pass?

```python type
rng = np.random.default_rng(200)
n_in, n_hid = 4, 6
W = rng.normal(0, 0.5, (n_hid, n_in)); b = rng.normal(0, 0.1, n_hid); v = rng.normal(0, 0.5, n_hid)
x_ex = rng.normal(0, 1, n_in); y_ex = 0.7
def forward(W, b, v):
    h = np.tanh(W @ x_ex + b)
    yhat = v @ h
    return 0.5 * (yhat - y_ex) ** 2, h, yhat
L, h, yhat = forward(W, b, v)
g_y = yhat - y_ex
g_h = g_y * v
g_z = g_h * (1 - h ** 2)
gW, gb, gv = np.outer(g_z, x_ex), g_z, g_y * h
analytic = np.concatenate([gW.ravel(), gb, gv])
params = np.concatenate([W.ravel(), b, v])
def loss_flat(p):
    return forward(p[:24].reshape(6, 4), p[24:30], p[30:])[0]
numeric = np.zeros_like(params)
evals = 0
for i in range(len(params)):
    e = np.zeros_like(params); e[i] = 1e-6
    numeric[i] = (loss_flat(params + e) - loss_flat(params - e)) / 2e-6
    evals += 2
rel = np.max(np.abs(analytic - numeric) / np.maximum(1e-8, np.abs(analytic) + np.abs(numeric)))
print(f"loss {L:.6f}; {len(params)} parameters")
print(f"largest relative discrepancy between back-propagation and finite differences: {rel:.2e}")
print(f"finite differences used {evals} forward passes; back-propagation used 1 forward + 1 backward pass")
print("dL/dv (back-prop):", gv.round(5))
```

```output
loss 0.488118; 36 parameters
largest relative discrepancy between back-propagation and finite differences: 1.71e-08
finite differences used 72 forward passes; back-propagation used 1 forward + 1 backward pass
dL/dv (back-prop): [-0.24308 -0.92038 -0.52228 -0.83597  0.59178 -0.86274]
```

The back-propagated gradient agrees with finite differences in every one of the 36 components, to a relative discrepancy of about 10⁻⁸, which is the accuracy of the finite differences themselves. The finite-difference check needed 72 forward passes; back-propagation needed one forward and one backward pass, each a handful of matrix operations. For a network with a billion parameters the ratio is a billion to one, which is why training large networks is possible at all. Every line of the backward pass is the multivariable chain rule: multiply by the local derivative, add over the routes.

## Reference: the multivariable chain rule and computational graphs

- Along a path: d/dt f(r(t)) = ∇f · r′(t).
- Coordinates: ∂u/∂r = u_x cos θ + u_y sin θ, ∂u/∂θ = r(−u_x sin θ + u_y cos θ); polar Laplacian u_rr + u_r/r + u_θθ/r².
- Computational graph: elementary operations with known local derivatives; contributions add over routes.
- Forward mode (dual numbers, ε² = 0): exact derivatives, one pass per input.
- Reverse mode (back-propagation): adjoints flow backwards from the output; one pass gives the full gradient.
- Always check hand-written gradients against finite differences.

As a transfer task, extend the `Var` engine with division and a `log` operation, and use it to compute the gradient of the logistic-regression loss −Σ[yᵢ log σ(w · xᵢ) + (1 − yᵢ) log(1 − σ(w · xᵢ))] for 20 data points with 3 features. Check the result against the closed form Σ(σ(w · xᵢ) − yᵢ)xᵢ, then run 200 steps of gradient descent with your engine and confirm the loss decreases. The next lesson studies the matrix of all first partial derivatives of a vector function: Jacobians in depth.
