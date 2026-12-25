# The chain rule

A weather balloon rises at 5 metres per second, and the air cools by 6.5 °C for every kilometre of height. How fast is the temperature around the balloon falling, in degrees per minute? You multiply: rate of temperature change per metre, times metres per second, times seconds per minute. That multiplication is the **chain rule**, the rule for differentiating one function fed into another. It is the most used rule in calculus. Every derivative of a function inside a function needs it, and it is the mathematical core of how neural networks learn.

[The chain rule and learning](#/notebook-lab?lesson=math-the-chain-rule-and-learning) used it to train a model by backpropagation. This lesson studies the rule itself: why rates multiply along a chain, the patterns it produces, rates along a path through space and time, derivatives of inverse functions, and how to extend [the dual numbers of the last lesson](#/notebook-lab?lesson=math-product-and-quotient-rules) so they differentiate sin, exp and log automatically.

Prerequisites: [the product and quotient rules](#/notebook-lab?lesson=math-product-and-quotient-rules) and [the derivative and its basic rules](#/notebook-lab?lesson=math-derivative-rules). Run the demos in order: the first one imports the libraries the rest use.

## 1. Why rates multiply

Think of three meshed gears. If gear B turns 3 times for every turn of A, and C turns 2 times for every turn of B, then C turns 3 × 2 = 6 times for every turn of A. Rates of change compose the same way. If y depends on u and u depends on x, then a small change Δx causes Δu ≈ u′(x)Δx, which causes Δy ≈ y′(u)Δu ≈ y′(u)u′(x)Δx. So dy/dx = (dy/du)(du/dx). For a composition f(g(x)), the derivative is f′(g(x)) · g′(x): the outer derivative, evaluated at the inner function, times the inner derivative.

Leibniz's notation makes it look like cancelling fractions, which is a good memory aid and nearly a proof: the "du" cancels. The one subtlety is where to evaluate the outer derivative. In (x² + 1)³, the outer function is u³ with derivative 3u², and it must be evaluated at u = x² + 1, not at x.

::: math
\[ \frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dx}, \qquad \big(f(g(x))\big)' = f'\big(g(x)\big)\,g'(x), \qquad \big((x^2+1)^3\big)' = 3(x^2+1)^2\cdot 2x \]
- Outer derivative at the inner value, times the inner derivative.
In code: compute the derivative of sin(x²) by the chain rule, compare with a central difference and SymPy, and show the size of the error made by forgetting the inner derivative.
:::

Predict before running: the derivative of sin(x²) at x = 1.5. Is it closer to cos(2.25) ≈ −0.63 or to something else?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt

x0 = 1.5
chain = math.cos(x0 ** 2) * 2 * x0
forgot = math.cos(x0 ** 2)
h = 1e-5
central = (math.sin((x0 + h) ** 2) - math.sin((x0 - h) ** 2)) / (2 * h)
x = sp.symbols("x")
print(f"chain rule cos(x^2) * 2x = {chain:.8f};  central difference {central:.8f};  SymPy: {sp.diff(sp.sin(x ** 2), x)}")
print(f"forgetting the inner derivative gives cos(x^2) = {forgot:.8f}, off by a factor of 2x = {2 * x0}")
print("gears: 3 turns per turn, then 2 per turn ->", 3 * 2, "turns of C per turn of A")
```

```output
chain rule cos(x^2) * 2x = -1.88452087;  central difference -1.88452087;  SymPy: 2*x*cos(x**2)
forgetting the inner derivative gives cos(x^2) = -0.62817362, off by a factor of 2x = 3.0
gears: 3 turns per turn, then 2 per turn -> 6 turns of C per turn of A
```

The chain rule gives cos(2.25) × 3 ≈ −1.885, matching the central difference and SymPy's 2x cos(x²). Forgetting the inner derivative gives −0.628, wrong by exactly the factor 2x = 3: the inner function x² is changing three times as fast as x itself at x = 1.5, and that speed-up passes through to the output.

## 2. Patterns and the inside derivative

Most chain-rule calculations follow a few patterns. A power of a function: (g(x)ⁿ)′ = n g(x)ⁿ⁻¹ g′(x). A root: (√g)′ = g′/(2√g). A reciprocal: (1/g)′ = −g′/g², which is also the quotient rule with a constant on top. An exponential: (e^{g(x)})′ = e^{g(x)} g′(x). In each case the inner derivative g′(x) appears as a final factor. Longer chains just keep multiplying: (f(g(h(x))))′ = f′(g(h(x))) · g′(h(x)) · h′(x).

A useful special case is a linear inner function: (f(ax + b))′ = a f′(ax + b). Stretching the input by a stretches every slope by a. That is why sin(3x) oscillates three times as fast as sin x and has slopes three times as steep, and why the bell curve e^{−x²/2σ²} gets steeper as σ shrinks.

::: math
\[ (g^n)' = n g^{n-1}g', \quad (\sqrt g)' = \frac{g'}{2\sqrt g}, \quad \Big(\frac1g\Big)' = -\frac{g'}{g^2}, \quad (e^{g})' = e^{g}g', \quad \big(f(ax+b)\big)' = a\,f'(ax+b) \]
- Three-step chains: \( (f\circ g\circ h)' = f'(g(h))\cdot g'(h)\cdot h' \).
In code: differentiate five compositions with SymPy, check each against the pattern written out by hand at x = 0.8, and differentiate a three-level chain.
:::

Predict before running: what is the derivative of √(1 + x²) at x = 0.8?

```python type
cases = [((3 * x ** 2 - 1) ** 4, lambda t: 4 * (3 * t * t - 1) ** 3 * 6 * t),
         (sp.sqrt(1 + x ** 2), lambda t: 2 * t / (2 * math.sqrt(1 + t * t))),
         (1 / (2 + sp.cos(x)), lambda t: math.sin(t) / (2 + math.cos(t)) ** 2),
         (sp.exp(-x ** 2 / 2), lambda t: math.exp(-t * t / 2) * (-t)),
         (sp.sin(3 * x + 1), lambda t: 3 * math.cos(3 * t + 1))]
for expr, hand in cases:
    d = sp.diff(expr, x)
    print(f"{str(expr):22s} -> {str(sp.simplify(d)):40s} at 0.8: SymPy {float(d.subs(x, 0.8)):+.6f}, by hand {hand(0.8):+.6f}")
three = sp.sin(sp.exp(x ** 2))
print("three levels:", sp.diff(three, x), " = cos(e^(x^2)) * e^(x^2) * 2x")
```

```output
(3*x**2 - 1)**4        -> 24*x*(3*x**2 - 1)**3                     at 0.8: SymPy +14.950810, by hand +14.950810
sqrt(x**2 + 1)         -> x/sqrt(x**2 + 1)                         at 0.8: SymPy +0.624695, by hand +0.624695
1/(cos(x) + 2)         -> sin(x)/(cos(x) + 2)**2                   at 0.8: SymPy +0.098643, by hand +0.098643
exp(-x**2/2)           -> -x*exp(-x**2/2)                          at 0.8: SymPy -0.580919, by hand -0.580919
sin(3*x + 1)           -> 3*cos(3*x + 1)                           at 0.8: SymPy -2.900395, by hand -2.900395
three levels: 2*x*exp(x**2)*cos(exp(x**2))  = cos(e^(x^2)) * e^(x^2) * 2x
```

Each hand-written pattern agrees with SymPy to six decimals at x = 0.8. The derivative of √(1 + x²) there is x/√(1 + x²) = 0.8/√1.64 ≈ 0.6247: the 2 from differentiating x² cancels the 2 in the square-root rule. For the reciprocal, the derivative of 2 + cos x is −sin x, and the two minus signs cancel. The three-level chain sin(e^{x²}) multiplies three factors, one for each layer, exactly as the gears did.

::: challenge Derivative of a composition [easy]
Write `compose_derivative(f, df, g, dg, x)` that returns the derivative of f(g(x)) at x, given the functions f and g and their derivatives df and dg, using the chain rule. Then use it to define `answer` as the derivative of e^{sin x} at x = 1.2, using `math.exp`, `math.sin` and `math.cos`.
```python starter
def compose_derivative(f, df, g, dg, x):
    return df(x) * dg(x)

answer = compose_derivative(math.exp, math.exp, math.sin, math.cos, 1.2)
```
```python solution
def compose_derivative(f, df, g, dg, x):
    return df(g(x)) * dg(x)

answer = compose_derivative(math.exp, math.exp, math.sin, math.cos, 1.2)
```
```python test
assert math.isclose(compose_derivative(lambda u: u ** 3, lambda u: 3 * u * u, lambda t: t * t + 1, lambda t: 2 * t, 1.0), 24.0), "(x^2 + 1)^3 at 1: 3(2)^2 * 2 = 24. Evaluate the outer derivative at g(x), not at x."
assert math.isclose(answer, math.exp(math.sin(1.2)) * math.cos(1.2)), "e^(sin x) has derivative e^(sin x) cos x."
assert math.isclose(compose_derivative(math.sin, math.cos, lambda t: 3 * t, lambda t: 3.0, 0.5), 3 * math.cos(1.5)), "sin(3x): the inner slope 3 multiplies."
"SUCCESS: You applied the chain rule to a composition."
```
Hint: The outer derivative must be evaluated at the inner value: df(g(x)), not df(x).
:::

## 3. Rates along a path

The chain rule connects rates in different variables. The balloon's temperature depends on height, T(h), and height depends on time, h(t). The temperature it records is T(h(t)), and its rate of change is dT/dt = T′(h) · h′(t): the temperature gradient in space times the climb rate. With a lapse rate of −6.5 °C per km (−0.0065 °C per m) and a climb of 5 m/s, the balloon sees −0.0325 °C per second, almost 2 °C per minute.

The same reasoning answers many practical questions. A car's fuel use per hour is fuel per kilometre times kilometres per hour. The rate a radar reading changes depends on how the distance depends on position, times the speed. When the inner function is not a straight line, for example when the climb rate falls as the balloon rises, the product changes over time, and the chain rule still gives the instantaneous rate at each moment.

::: math
\[ \frac{dT}{dt} = \frac{dT}{dh}\cdot\frac{dh}{dt}, \qquad T(h) = T_0 - 0.0065\,h \;\Rightarrow\; \frac{dT}{dt} = -0.0065\,h'(t) \]
- Units multiply too: (°C per m) × (m per s) = °C per s. Checking units is a good test of a chain-rule calculation.
In code: simulate a balloon whose climb rate slows from 6 m/s, compute dT/dt by the chain rule at several times, compare with differences of the recorded temperatures, and plot height and temperature.
:::

Predict before running: if the climb rate halves, what happens to the rate at which the balloon's temperature falls?

```python type
t = np.linspace(0, 3600, 3601)
height = 6 * 1200 * (1 - np.exp(-t / 1200))
climb = 6 * np.exp(-t / 1200)
T = 15 - 0.0065 * height
for ti in (0, 600, 1800, 3600):
    chain_rate = -0.0065 * climb[ti]
    diff_rate = (T[min(ti + 1, 3600)] - T[max(ti - 1, 0)]) / (min(ti + 1, 3600) - max(ti - 1, 0))
    print(f"t = {ti:4d} s: height {height[ti]:6.0f} m, climb {climb[ti]:.3f} m/s, dT/dt chain rule {chain_rate * 60:+.4f} C/min, from data {diff_rate * 60:+.4f} C/min")
fig, ax1 = plt.subplots(figsize=(7, 3.5))
ax1.plot(t / 60, height, label="height (m)"); ax2 = ax1.twinx(); ax2.plot(t / 60, T, "C1", label="temperature (C)")
ax1.set_xlabel("minutes"); ax1.set_ylabel("height (m)"); ax2.set_ylabel("temperature (C)")
plt.show()
```

```output
t =    0 s: height      0 m, climb 6.000 m/s, dT/dt chain rule -2.3400 C/min, from data -2.3390 C/min
t =  600 s: height   2833 m, climb 3.639 m/s, dT/dt chain rule -1.4193 C/min, from data -1.4193 C/min
t = 1800 s: height   5593 m, climb 1.339 m/s, dT/dt chain rule -0.5221 C/min, from data -0.5221 C/min
t = 3600 s: height   6842 m, climb 0.299 m/s, dT/dt chain rule -0.1165 C/min, from data -0.1166 C/min
```

At launch the balloon climbs 6 m/s and the temperature falls at about 2.34 °C per minute. As the climb slows, the cooling slows in proportion: halving the climb rate halves the rate of cooling, because the temperature gradient in height is constant. The chain-rule rates agree with differences of the recorded temperatures, small differences at the ends coming from the one-sided steps there.

## 4. Derivatives of inverse functions

If f and g are inverses, so that f(g(x)) = x, differentiate both sides with the chain rule: f′(g(x)) · g′(x) = 1, so g′(x) = 1/f′(g(x)). The slope of an inverse function is the reciprocal of the original slope at the matching point. Geometrically, the graph of g is the graph of f reflected in the line y = x, which swaps rise and run, so slopes turn into their reciprocals.

This gives derivatives of functions defined as inverses, without new limits. √x is the inverse of x², so (√x)′ = 1/(2√x). arcsin x is the inverse of sin, so (arcsin x)′ = 1/cos(arcsin x) = 1/√(1 − x²). It also works numerically for functions with no formula for their inverse: if a sensor reading is v = f(T) for a known curve f, the sensitivity of the inferred temperature to the reading is 1/f′(T) at the current temperature.

::: math
\[ f(g(x)) = x \;\Rightarrow\; g'(x) = \frac{1}{f'(g(x))}, \qquad (\sqrt x)' = \frac{1}{2\sqrt x}, \qquad (\arcsin x)' = \frac{1}{\sqrt{1-x^2}} \]
- Where f′ = 0 the inverse has a vertical tangent: no derivative.
In code: check the inverse rule for √x and arcsin, then invert a function with no closed-form inverse, f(x) = x + eˣ, by Newton's method and compute its inverse's slope.
:::

Predict before running: for f(x) = x + eˣ, what is the slope of the inverse function at y = 1? (Hint: f(0) = 1.)

```python type
for xv in (0.25, 4.0):
    print(f"sqrt at {xv}: inverse rule 1/(2 sqrt x) = {1 / (2 * math.sqrt(xv)):.6f}, central difference {(math.sqrt(xv + 1e-6) - math.sqrt(xv - 1e-6)) / 2e-6:.6f}")
print("SymPy d/dx asin(x) =", sp.diff(sp.asin(x), x))
f = lambda t: t + math.exp(t); df = lambda t: 1 + math.exp(t)
def invert(y, guess=0.0):
    t = guess
    for _ in range(50):
        t -= (f(t) - y) / df(t)
    return t
for y in (1.0, 5.0):
    xv = invert(y)
    slope = 1 / df(xv)
    num = (invert(y + 1e-6) - invert(y - 1e-6)) / 2e-6
    print(f"y = {y}: inverse value {xv:.6f}, inverse slope 1/f'(x) = {slope:.6f}, central difference {num:.6f}")
```

```output
sqrt at 0.25: inverse rule 1/(2 sqrt x) = 1.000000, central difference 1.000000
sqrt at 4.0: inverse rule 1/(2 sqrt x) = 0.250000, central difference 0.250000
SymPy d/dx asin(x) = 1/sqrt(1 - x**2)
y = 1.0: inverse value 0.000000, inverse slope 1/f'(x) = 0.500000, central difference 0.500000
y = 5.0: inverse value 1.306559, inverse slope 1/f'(x) = 0.213063, central difference 0.213063
```

The inverse rule matches central differences for √x: slope 1 at x = 0.25 and 0.25 at x = 4. SymPy's derivative of arcsin is 1/√(1 − x²). The function x + eˣ has no formula for its inverse, but Newton's method finds it, and at y = 1 the inverse value is 0, where f′ = 2, so the inverse's slope is ½. At y = 5 the inverse value is about 1.307 and the slope about 0.213. Both match central differences of the numerical inverse.

::: challenge Slope of an inverse function [medium]
Write `inverse_slope(f, df, y, x0=0.0)` that finds x with f(x) = y by Newton's method (x ← x − (f(x) − y)/df(x), starting from x0, until |f(x) − y| < 1e-12 or 100 steps) and returns (x, slope) where slope = 1/f′(x) is the derivative of the inverse function at y. Raise `ValueError` if f′(x) is zero at the solution (within 1e-14), where the inverse has a vertical tangent.
```python starter
def inverse_slope(f, df, y, x0=0.0):
    x = x0
    for _ in range(100):
        x -= (f(x) - y) / df(x)
    return x, df(x)
```
```python solution
def inverse_slope(f, df, y, x0=0.0):
    x = x0
    for _ in range(100):
        if abs(f(x) - y) < 1e-12:
            break
        x -= (f(x) - y) / df(x)
    d = df(x)
    if abs(d) < 1e-14:
        raise ValueError("f'(x) = 0: the inverse has a vertical tangent")
    return x, 1.0 / d
```
```python test
_x, _s = inverse_slope(lambda t: t + math.exp(t), lambda t: 1 + math.exp(t), 1.0)
assert abs(_x) < 1e-10 and math.isclose(_s, 0.5), "The inverse of x + e^x at y = 1: x = 0 and slope 1/f'(0) = 1/2, the reciprocal."
_x, _s = inverse_slope(lambda t: t ** 3, lambda t: 3 * t * t, 8.0, 1.0)
assert math.isclose(_x, 2.0) and math.isclose(_s, 1 / 12), "The cube root at 8: slope 1/(3 * 2^2)."
_x, _s = inverse_slope(math.sin, math.cos, 0.5)
assert math.isclose(_s, 1 / math.sqrt(1 - 0.25)), "arcsin at 0.5: 1/sqrt(1 - 0.25)."
try:
    inverse_slope(lambda t: t ** 3, lambda t: 3 * t * t, 0.0, 0.0)
except ValueError:
    pass
else:
    assert False, "The cube root at 0 has a vertical tangent: f'(0) = 0."
"SUCCESS: You found the slope of an inverse function with the chain rule."
```
Hint: Stop Newton's method when f(x) is already within 1e-12 of y; otherwise starting at an exact root would divide by zero. The inverse's slope is the reciprocal 1/f′(x), not f′(x).
:::

## 5. Automatic differentiation for elementary functions

The dual numbers of the last lesson handled +, −, × and ÷. To handle sin, exp and log, each function needs one more rule, and that rule is the chain rule. If u = a + bε, then sin(u) = sin a + (cos a) b ε: the value is sin a, and the derivative part is the outer derivative cos a times the inner derivative b. Likewise exp(u) = eᵃ + eᵃb ε and log(u) = ln a + (b/a) ε. With those three rules added, every formula built from them is differentiated exactly.

This makes the chain rule mechanical. A program that computes f(x) step by step, layer after layer, can carry each intermediate value's derivative alongside it, multiplying by each layer's local derivative as it goes. Forward-mode automatic differentiation is exactly that. It is how scientific software computes exact derivatives of long simulations, and reversing the order of the multiplications gives the backpropagation used to train neural networks.

::: math
\[ \sin(a + b\varepsilon) = \sin a + b\cos a\,\varepsilon, \qquad e^{a+b\varepsilon} = e^a + b\,e^a\varepsilon, \qquad \ln(a + b\varepsilon) = \ln a + \frac ba\varepsilon \]
- Each rule is the chain rule: outer derivative at a, times the inner derivative b.
In code: add sin, cos, exp and log to a dual number type, differentiate a deep composition at x = 0.7, and compare with SymPy and a central difference.
:::

Predict before running: will the dual-number result agree with SymPy as closely as for the rational function last lesson?

```python type
class D:
    def __init__(self, v, d=0.0):
        self.v, self.d = v, d
    def _c(self, o):
        return o if isinstance(o, D) else D(o)
    def __add__(self, o):
        o = self._c(o); return D(self.v + o.v, self.d + o.d)
    __radd__ = __add__
    def __mul__(self, o):
        o = self._c(o); return D(self.v * o.v, self.d * o.v + self.v * o.d)
    __rmul__ = __mul__
    def __truediv__(self, o):
        o = self._c(o); return D(self.v / o.v, (self.d * o.v - self.v * o.d) / o.v ** 2)
def dsin(u): return D(math.sin(u.v), math.cos(u.v) * u.d)
def dexp(u): return D(math.exp(u.v), math.exp(u.v) * u.d)
def dlog(u): return D(math.log(u.v), u.d / u.v)

F = lambda t: dlog(1 + dexp(dsin(t * t))) / (1 + t * t)
Fs = sp.log(1 + sp.exp(sp.sin(x ** 2))) / (1 + x ** 2)
res = F(D(0.7, 1.0))
Fn = lambda t: math.log(1 + math.exp(math.sin(t * t))) / (1 + t * t)
print(f"dual numbers {res.d:.15f}\nSymPy        {float(sp.diff(Fs, x).subs(x, 0.7)):.15f}\ncentral diff {(Fn(0.7 + 1e-5) - Fn(0.7 - 1e-5)) / 2e-5:.15f}")
```

```output
dual numbers -0.092490080250875
SymPy        -0.092490080250875
central diff -0.092490080283447
```

The dual-number derivative of log(1 + e^{sin x²})/(1 + x²) agrees with SymPy to the last printed digit or so, while the central difference is good to about ten. Five layers of composition and a quotient were handled by four short rules applied automatically; nobody wrote out the derivative formula, which SymPy shows is long.

::: challenge Dual numbers with elementary functions [hard]
Write a class `Dual(val, der=0.0)` supporting `+`, `-`, `*` and `/` with plain numbers on either side (as in the last lesson), plus functions `d_sin`, `d_cos`, `d_exp` and `d_log` that take a Dual and return a Dual using the chain rule. Then write `derivative(f, x)` that evaluates f at `Dual(x, 1.0)` and returns the derivative part.
```python starter
class Dual:
    def __init__(self, val, der=0.0):
        self.val, self.der = val, der
    def __add__(self, o):
        o = o if isinstance(o, Dual) else Dual(o)
        return Dual(self.val + o.val, self.der + o.der)
    __radd__ = __add__
    def __mul__(self, o):
        o = o if isinstance(o, Dual) else Dual(o)
        return Dual(self.val * o.val, self.der * o.val + self.val * o.der)
    __rmul__ = __mul__

def d_sin(u): return Dual(math.sin(u.val), math.cos(u.val))
def d_cos(u): return Dual(math.cos(u.val), math.sin(u.val))
def d_exp(u): return Dual(math.exp(u.val), math.exp(u.val))
def d_log(u): return Dual(math.log(u.val), 1 / u.val)

def derivative(f, x):
    return f(Dual(x, 1.0)).der
```
```python solution
class Dual:
    def __init__(self, val, der=0.0):
        self.val, self.der = val, der
    @staticmethod
    def _w(o):
        return o if isinstance(o, Dual) else Dual(o)
    def __add__(self, o):
        o = Dual._w(o); return Dual(self.val + o.val, self.der + o.der)
    __radd__ = __add__
    def __neg__(self):
        return Dual(-self.val, -self.der)
    def __sub__(self, o):
        return self + (-Dual._w(o))
    def __rsub__(self, o):
        return Dual._w(o) - self
    def __mul__(self, o):
        o = Dual._w(o); return Dual(self.val * o.val, self.der * o.val + self.val * o.der)
    __rmul__ = __mul__
    def __truediv__(self, o):
        o = Dual._w(o); return Dual(self.val / o.val, (self.der * o.val - self.val * o.der) / o.val ** 2)
    def __rtruediv__(self, o):
        return Dual._w(o) / self

def d_sin(u): return Dual(math.sin(u.val), math.cos(u.val) * u.der)
def d_cos(u): return Dual(math.cos(u.val), -math.sin(u.val) * u.der)
def d_exp(u): return Dual(math.exp(u.val), math.exp(u.val) * u.der)
def d_log(u): return Dual(math.log(u.val), u.der / u.val)

def derivative(f, x):
    return f(Dual(x, 1.0)).der
```
```python test
assert math.isclose(derivative(d_sin, 0.3), math.cos(0.3)), "sin x has derivative cos x."
assert math.isclose(derivative(lambda t: d_sin(3 * t), 0.3), 3 * math.cos(0.9)), "sin(3x): multiply by the inner derivative u.der."
assert math.isclose(derivative(d_cos, 0.3), -math.sin(0.3)), "cos x has derivative -sin x: mind the sign."
assert math.isclose(derivative(lambda t: d_exp(t * t), 1.1), 2.2 * math.exp(1.21)), "e^(x^2)."
assert math.isclose(derivative(lambda t: d_log(1 + t * t) - t / 2, 2.0), 4 / 5 - 0.5), "log(1 + x^2) - x/2: needs subtraction and division by a number."
_F = lambda t: d_log(1 + d_exp(d_sin(t * t))) / (1 + t * t)
assert math.isclose(derivative(_F, 0.7), float(sp.diff(Fs, x).subs(x, 0.7)), rel_tol=1e-12), "The five-layer example from section 5."
"SUCCESS: You built automatic differentiation for elementary functions with the chain rule."
```
Hint: Each function's derivative part is (outer derivative at u.val) × u.der. The starter forgets the × u.der and gets the sign of cos′ wrong. Add `__neg__`, `__sub__`, `__rsub__`, `__truediv__` and `__rtruediv__`.
:::

## Reference: the chain rule

- (f(g(x)))′ = f′(g(x)) · g′(x); in Leibniz form dy/dx = (dy/du)(du/dx). Rates multiply along a chain.
- Patterns: (gⁿ)′ = ngⁿ⁻¹g′, (√g)′ = g′/(2√g), (1/g)′ = −g′/g², (e^g)′ = e^g g′, (f(ax + b))′ = af′(ax + b).
- Rates along a path: dT/dt = (dT/dh)(dh/dt); check that the units multiply correctly.
- Inverse functions: g′(x) = 1/f′(g(x)); vertical tangent where f′ = 0.
- Dual numbers: sin, exp, log of a + bε use the chain rule; forward-mode automatic differentiation.

As a transfer task, a ladder 5 m long slides with its foot moving away from the wall at 0.3 m/s. Write the height of its top as a function of the foot's distance x, h(x) = √(25 − x²), and use the chain rule to find how fast the top is falling when x = 3 and when x = 4.8. What happens as x approaches 5? The next lesson finds the derivatives of the exponential, logarithmic and trigonometric functions from first principles.
