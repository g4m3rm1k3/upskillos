# The product and quotient rules

A shop's revenue is price times the number sold. Raise the price and each sale earns more, but fewer people buy. Whether revenue goes up or down depends on how those two changes combine, and the answer is the **product rule**. A factory's average cost per item is total cost divided by the number made; the output that makes it smallest comes from the **quotient rule**. These two rules extend the derivative from sums of powers to products and ratios, and with them almost every formula you meet can be differentiated.

The [previous lesson](#/notebook-lab?lesson=math-derivative-rules) proved the rules for constants, sums and powers. This lesson derives the product rule from a picture of a growing rectangle, applies it to pricing, derives the quotient rule from the product rule, applies it to average cost, shows that relative growth rates add for products, and ends by building **automatic differentiation**: a number type that carries its own derivative and applies these rules by itself, the technique inside every machine-learning library.

Prerequisites: [the derivative and its basic rules](#/notebook-lab?lesson=math-derivative-rules) and [propagating measurement error](#/notebook-lab?lesson=math-error-propagation). Run the demos in order: the first one imports the libraries the rest use.

## 1. The product rule from a growing rectangle

Picture f(x)·g(x) as the area of a rectangle with width f and height g. Nudge x by h: the width grows by Δf ≈ f′h and the height by Δg ≈ g′h. The new area is (f + Δf)(g + Δg) = fg + gΔf + fΔg + ΔfΔg. The change in area is two thin strips, g·Δf and f·Δg, plus a tiny corner ΔfΔg. Divide by h and let h → 0: the strips give gf′ + fg′, and the corner, which is roughly f′g′h², vanishes. So (fg)′ = f′g + fg′.

The common mistake is to guess (fg)′ = f′g′, which is the corner, the one part that disappears. For example, (x · x)′ is 2x, but x′ · x′ = 1. The product rule says each factor's change counts, weighted by the other factor's size.

::: math
\[ (fg)' = f'g + fg', \qquad \Delta(fg) = g\,\Delta f + f\,\Delta g + \Delta f\,\Delta g \]
- The corner \(\Delta f\,\Delta g\) is of order h², so it vanishes after dividing by h.
In code: for f = x² and g = sin x, measure the two strips and the corner for shrinking h, compare with the product rule, and check the wrong guess f′g′.
:::

Predict before running: as h shrinks by a factor of 10, by what factor does the corner shrink?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt

x0 = 1.2
f, df = lambda t: t ** 2, lambda t: 2 * t
g, dg = lambda t: math.sin(t), lambda t: math.cos(t)
print(f"product rule: f'g + fg' = {df(x0) * g(x0) + f(x0) * dg(x0):.8f};  wrong guess f'g' = {df(x0) * dg(x0):.8f}")
for h in (1e-1, 1e-2, 1e-3):
    Df, Dg = f(x0 + h) - f(x0), g(x0 + h) - g(x0)
    strips, corner = g(x0) * Df + f(x0) * Dg, Df * Dg
    print(f"h = {h:g}: strips/h = {strips / h:.8f}, corner/h = {corner / h:.2e}, total change/h = {(f(x0 + h) * g(x0 + h) - f(x0) * g(x0)) / h:.8f}")
x = sp.symbols("x")
print("SymPy:", sp.diff(x ** 2 * sp.sin(x), x))
```

```output
product rule: f'g + fg' = 2.75868897;  wrong guess f'g' = 0.86965861
h = 0.1: strips/h = 2.78397275, corner/h = 7.88e-02, total change/h = 2.86277050
h = 0.01: strips/h = 2.76129004, corner/h = 8.62e-03, total change/h = 2.76991041
h = 0.001: strips/h = 2.75894986, corner/h = 8.69e-04, total change/h = 2.75981876
SymPy: x**2*cos(x) + 2*x*sin(x)
```

The product rule gives about 2.7587 at x = 1.2, while the wrong guess gives about 0.87: not close. As h shrinks, the strips divided by h converge to the product-rule value, and the corner divided by h shrinks tenfold with each tenfold reduction in h, because the corner itself is of order h². SymPy writes the same derivative as x² cos x + 2x sin x.

## 2. Pricing: when does raising the price raise revenue?

A café sells q(p) coffees a day at price p, and sales fall as price rises. Revenue is R(p) = p · q(p), a product, so R′(p) = q(p) + p · q′(p). The first term is the gain from charging more on every coffee already sold; the second, negative because q′ < 0, is the loss from customers who leave. Revenue rises with price while the gain wins, and is largest where they balance, R′ = 0.

Dividing R′ = q + pq′ by q gives 1 + pq′/q. The quantity pq′/q is the **price elasticity of demand**: the percentage change in sales for a 1% change in price. Revenue is maximised exactly where the elasticity is −1. If demand is inelastic (elasticity between −1 and 0), raising prices raises revenue; if elastic (below −1), it lowers it. For the linear demand q = a − bp, setting R′ = a − 2bp = 0 gives the best price a/(2b).

::: math
\[ R(p) = p\,q(p), \qquad R'(p) = q(p) + p\,q'(p) = q\Big(1 + \frac{p\,q'}{q}\Big), \qquad \text{elasticity } E = \frac{p\,q'(p)}{q(p)}, \qquad R' = 0 \iff E = -1 \]
- Linear demand q = a − bp: R′ = a − 2bp, best price a/(2b).
In code: with demand q(p) = 400 − 80p coffees a day, compute revenue, its derivative and the elasticity across prices, find the best price, and plot revenue against price.
:::

Predict before running: at a price of £2, is demand elastic or inelastic? Should the café raise or lower its price?

```python type
a_, b_ = 400.0, 80.0
q = lambda p: a_ - b_ * p
R = lambda p: p * q(p)
dR = lambda p: q(p) + p * (-b_)
E = lambda p: p * (-b_) / q(p)
for p in (1.5, 2.0, 2.5, 3.0, 3.5):
    print(f"price {p:.2f}: sales {q(p):5.0f}, revenue {R(p):6.1f}, R'(p) {dR(p):+7.1f}, elasticity {E(p):+.3f}")
best = a_ / (2 * b_)
print(f"best price a/(2b) = {best:.2f}, revenue {R(best):.1f}, elasticity there {E(best):.3f}")
ps = np.linspace(0, 5, 200)
plt.plot(ps, ps * (a_ - b_ * ps)); plt.axvline(best, ls="--"); plt.xlabel("price (£)"); plt.ylabel("revenue per day (£)")
plt.show()
```

```output
price 1.50: sales   280, revenue  420.0, R'(p)  +160.0, elasticity -0.429
price 2.00: sales   240, revenue  480.0, R'(p)   +80.0, elasticity -0.667
price 2.50: sales   200, revenue  500.0, R'(p)    +0.0, elasticity -1.000
price 3.00: sales   160, revenue  480.0, R'(p)   -80.0, elasticity -1.500
price 3.50: sales   120, revenue  420.0, R'(p)  -160.0, elasticity -2.333
best price a/(2b) = 2.50, revenue 500.0, elasticity there -1.000
```

At £2 the café sells 240 coffees for £480 a day, and R′ is +80: each extra pound of price would add about £80 of revenue, and the elasticity of −0.667 says demand is inelastic, so it should raise the price. The best price is £2.50, where revenue peaks at £500 and the elasticity is exactly −1. Beyond that, R′ is negative and demand is elastic: at £3.50, raising the price further loses revenue quickly.

::: challenge The revenue-maximising price [easy]
For linear demand q(p) = a − b·p, write `best_price(a, b)` that returns (price, revenue) at the revenue-maximising price. Derive the price from R′(p) = q(p) + p·q′(p) = 0 with the product rule, and compute the revenue there. Raise `ValueError` unless a > 0 and b > 0.
```python starter
def best_price(a, b):
    price = a / b
    return price, price * (a - b * price)
```
```python solution
def best_price(a, b):
    if a <= 0 or b <= 0:
        raise ValueError("need a > 0 and b > 0")
    price = a / (2 * b)
    return price, price * (a - b * price)
```
```python test
assert np.allclose(best_price(400, 80), (2.5, 500)), "R'(p) = (a - b p) + p(-b) = a - 2bp, so the best price is a/(2b), not a/b (where sales are zero)."
assert np.allclose(best_price(100, 2), (25, 1250)), "Another demand curve."
try:
    best_price(100, 0)
except ValueError:
    pass
else:
    assert False, "With b = 0 demand does not fall with price: there is no best price."
"SUCCESS: You found the best price with the product rule."
```
Hint: The starter's price a/b is where sales fall to zero, so its revenue is zero. Solve a − 2bp = 0.
:::

## 3. The quotient rule, and average cost

For a ratio u = f/g, write f = u·g and apply the product rule: f′ = u′g + ug′. Solve for u′ = (f′ − ug′)/g, and substitute u = f/g to get u′ = (f′g − fg′)/g². That is the **quotient rule**. The minus sign and the order matter: the numerator is "derivative of top times bottom, minus top times derivative of bottom". It gives, for example, (tan x)′ = (sin x / cos x)′ = (cos² x + sin² x)/cos² x = 1/cos² x.

Average cost is a quotient: A(q) = C(q)/q, the total cost divided by the number made. Its derivative is A′ = (C′q − C)/q², which is zero exactly when C′(q) = C(q)/q: when **marginal cost equals average cost**. That makes sense without calculus: if making one more item costs less than the current average, it pulls the average down; if more, it pushes it up. So the average is lowest where the two are equal.

::: math
\[ \Big(\frac fg\Big)' = \frac{f'g - fg'}{g^2}, \qquad A(q) = \frac{C(q)}{q}, \quad A'(q) = \frac{C'(q)\,q - C(q)}{q^2} = 0 \iff C'(q) = A(q) \]
- Derivation: f = (f/g)·g, then the product rule, solved for (f/g)′.
In code: check the quotient rule on tan x, then for a cost C(q) = 2000 + 5q + 0.002q², find where average cost is smallest and check that marginal and average cost agree there.
:::

Predict before running: is the cheapest average cost per item reached at a large output or a small one? Why?

```python type
print("d/dx tan x =", sp.simplify(sp.diff(sp.sin(x) / sp.cos(x), x)), "  quotient rule:", sp.simplify((sp.cos(x) * sp.cos(x) - sp.sin(x) * (-sp.sin(x))) / sp.cos(x) ** 2))
C = lambda qq: 2000 + 5 * qq + 0.002 * qq ** 2
dC = lambda qq: 5 + 0.004 * qq
A = lambda qq: C(qq) / qq
qs = np.linspace(50, 3000, 59001)
qbest = qs[np.argmin(A(qs))]
print(f"average cost is smallest at q = {qbest:.1f}: average {A(qbest):.4f}, marginal {dC(qbest):.4f}")
print(f"exact: C'(q) = C(q)/q gives 0.002 q^2 = 2000, q = {math.sqrt(2000 / 0.002):.1f}")
plt.plot(qs, A(qs), label="average cost C(q)/q"); plt.plot(qs, dC(qs), label="marginal cost C'(q)")
plt.axvline(qbest, ls="--", color="gray"); plt.ylim(0, 25); plt.xlabel("units made"); plt.legend()
plt.show()
```

```output
d/dx tan x = cos(x)**(-2)   quotient rule: cos(x)**(-2)
average cost is smallest at q = 1000.0: average 9.0000, marginal 9.0000
exact: C'(q) = C(q)/q gives 0.002 q^2 = 2000, q = 1000.0
```

SymPy simplifies both the direct derivative and the quotient-rule expression for tan x to 1/cos² x. For the cost function, the average cost per item is smallest at 1,000 units, about 9 per item, and there the marginal cost is also 9. Setting C′(q) = C(q)/q and simplifying gives 0.002q² = 2000, so q = 1,000 exactly. In the plot, the marginal-cost line crosses the average-cost curve at its lowest point: below 1,000 the fixed cost of 2,000 dominates, and above it the rising cost of each extra unit does.

::: challenge Minimum average cost [medium]
For a cubic total cost C(q) = c₀ + c₁q + c₂q² + c₃q³ with c₀ > 0, write `min_average_cost(c0, c1, c2, c3)` returning (q, average) at the positive q where average cost C(q)/q is smallest. Use the quotient-rule condition C′(q)·q − C(q) = 0, which simplifies to the polynomial 2c₃q³ + c₂q² − c₀ = 0. Find its real positive roots with `np.roots`, and return the one with the smallest average cost. Raise `ValueError` if there is no positive real root.
```python starter
def min_average_cost(c0, c1, c2, c3):
    roots = np.roots([3 * c3, 2 * c2, c1])
    q = max(r.real for r in roots)
    return q, (c0 + c1 * q + c2 * q ** 2 + c3 * q ** 3) / q
```
```python solution
def min_average_cost(c0, c1, c2, c3):
    roots = np.roots([2 * c3, c2, 0.0, -c0])
    cands = [r.real for r in roots if abs(r.imag) < 1e-9 and r.real > 0]
    if not cands:
        raise ValueError("no positive critical point")
    avg = lambda q: (c0 + c1 * q + c2 * q ** 2 + c3 * q ** 3) / q
    q = min(cands, key=avg)
    return float(q), float(avg(q))
```
```python test
_q, _a = min_average_cost(2000, 5, 0.002, 0)
assert math.isclose(_q, 1000) and math.isclose(_a, 9), "The quadratic example from section 3. Solve C'(q) q - C(q) = 0, not C'(q) = 0."
_q, _a = min_average_cost(1000, 10, -0.05, 0.0001)
_grid = np.linspace(1, 2000, 200001)
_avg = (1000 + 10 * _grid - 0.05 * _grid ** 2 + 0.0001 * _grid ** 3) / _grid
assert abs(_q - _grid[np.argmin(_avg)]) < 0.05 and math.isclose(_a, _avg.min(), rel_tol=1e-6), "A cubic cost: compare with a fine grid search."
"SUCCESS: You minimised average cost with the quotient rule."
```
Hint: C′(q)·q − C(q) = (c₁q + 2c₂q² + 3c₃q³) − (c₀ + c₁q + c₂q² + c₃q³) = 2c₃q³ + c₂q² − c₀. Pass its coefficients, highest power first, to `np.roots`, and keep roots with negligible imaginary part and positive real part.
:::

## 4. Relative rates add

Divide the product rule by fg: (fg)′/(fg) = f′/f + g′/g. The left side is the **relative rate of change** of the product, its growth rate as a fraction of its size. So for a product, relative growth rates add; for a quotient, they subtract: (f/g)′/(f/g) = f′/f − g′/g. A country's total income is population × income per person; if population grows 1% a year and income per person 2%, total income grows about 3%. A ratio such as price per kilo moves by the difference of the two relative changes.

The same rule governs measurement error, as in [propagating measurement error](#/notebook-lab?lesson=math-error-propagation): small relative errors in the factors of a product add (in the worst case), because an error is just a small change. The area of a rectangle measured with 1% error in each side can be off by about 2%. This is the first sight of **logarithmic differentiation**: (ln(fg))′ = (ln f + ln g)′ turns products into sums, which later lessons use systematically.

::: math
\[ \frac{(fg)'}{fg} = \frac{f'}{f} + \frac{g'}{g}, \qquad \frac{(f/g)'}{f/g} = \frac{f'}{f} - \frac{g'}{g}, \qquad \frac{\Delta(fg)}{fg} \approx \frac{\Delta f}{f} + \frac{\Delta g}{g} \]
- Relative rate = growth rate per unit size, often written as a percentage per year.
In code: simulate population and income per person growing at 1% and 2% a year for 30 years, compare the growth of total income with the sum of rates, and propagate 1% errors through a rectangle's area.
:::

Predict before running: after 30 years at exactly 1% and 2%, does total income grow by exactly 3% a year?

```python type
years = np.arange(31)
pop = 50e6 * np.exp(0.01 * years)
ipp = 30000 * np.exp(0.02 * years)
total = pop * ipp
rate = np.diff(np.log(total))
print(f"continuous rates: total income grows at {rate.mean():.6f} per year (sum of rates 0.03)")
pop_d, ipp_d = 50e6 * 1.01 ** years, 30000 * 1.02 ** years
annual = (pop_d * ipp_d)[1:] / (pop_d * ipp_d)[:-1] - 1
print(f"annual compounding: total grows {annual[0]:.6f} per year = 1.01 x 1.02 - 1 (about 0.03, plus a tiny cross term 0.0002)")
w, ht = 4.0, 2.5
area_err = ((w * 1.01) * (ht * 1.01) - w * ht) / (w * ht)
print(f"rectangle with +1% error in each side: area off by {area_err:.4%} (relative errors add, plus their product)")
```

```output
continuous rates: total income grows at 0.030000 per year (sum of rates 0.03)
annual compounding: total grows 0.030200 per year = 1.01 x 1.02 - 1 (about 0.03, plus a tiny cross term 0.0002)
rectangle with +1% error in each side: area off by 2.0100% (relative errors add, plus their product)
```

With continuous growth rates, the total grows at exactly 0.03 a year: log turns the product into a sum, so the rates add exactly. With annual compounding, the total grows by 1.01 × 1.02 − 1 = 3.02% a year: the rates add, plus a tiny cross term 0.01 × 0.02, the same corner as in the rectangle picture. The rectangle's area is off by 2.01% for 1% errors in each side, for the same reason.

## 5. Automatic differentiation with dual numbers

These rules can be built into a number type. A **dual number** is a pair (value, derivative), written a + bε with the rule ε² = 0. Multiplying, (a + bε)(c + dε) = ac + (ad + bc)ε: the ε-part is exactly the product rule. Dividing gives the quotient rule, and adding gives the sum rule. Evaluate any formula on the input x + 1ε, and the result's ε-part is the exact derivative, with no limits, no step size and no rounding trade-off.

This is **forward-mode automatic differentiation**. It differs from symbolic differentiation (which manipulates formulas, as SymPy does) and from finite differences (which approximate). Machine-learning libraries use the same idea in reverse mode, the [chain rule and learning](#/notebook-lab?lesson=math-the-chain-rule-and-learning) lesson's backpropagation, to get derivatives of functions with millions of inputs. Python's operator overloading makes a working version a dozen lines long.

::: math
\[ (a + b\varepsilon) + (c + d\varepsilon) = (a+c) + (b+d)\varepsilon, \qquad (a + b\varepsilon)(c + d\varepsilon) = ac + (ad + bc)\varepsilon, \qquad \frac{a + b\varepsilon}{c + d\varepsilon} = \frac ac + \frac{bc - ad}{c^2}\varepsilon \]
- Evaluate f at x + 1ε: the result is f(x) + f′(x)ε. ε² = 0 throws away exactly the corner terms.
In code: build a minimal dual number class with +, −, ×, ÷ and powers by whole numbers, differentiate a rational function exactly at a point, and compare with SymPy and a central difference.
:::

Predict before running: will the dual-number derivative agree with SymPy's exact value to every printed digit?

```python type
class D:
    def __init__(self, v, d=0.0):
        self.v, self.d = v, d
    def _c(self, o):
        return o if isinstance(o, D) else D(o, 0.0)
    def __add__(self, o):
        o = self._c(o); return D(self.v + o.v, self.d + o.d)
    __radd__ = __add__
    def __sub__(self, o):
        o = self._c(o); return D(self.v - o.v, self.d - o.d)
    def __rsub__(self, o):
        return self._c(o) - self
    def __mul__(self, o):
        o = self._c(o); return D(self.v * o.v, self.d * o.v + self.v * o.d)
    __rmul__ = __mul__
    def __truediv__(self, o):
        o = self._c(o); return D(self.v / o.v, (self.d * o.v - self.v * o.d) / o.v ** 2)
    def __pow__(self, n):
        r = D(1.0)
        for _ in range(n):
            r = r * self
        return r

F = lambda t: (3 * t ** 3 - 2 * t + 1) / (t ** 2 + 1)
res = F(D(1.5, 1.0))
exact = sp.diff((3 * x ** 3 - 2 * x + 1) / (x ** 2 + 1), x).subs(x, sp.Rational(3, 2))
h = 1e-5
print(f"value {res.v:.15f}\ndual-number derivative {res.d:.15f}\nSymPy exact            {float(exact):.15f}\ncentral difference     {(F(1.5 + h) - F(1.5 - h)) / (2 * h):.15f}")
```

```output
value 2.500000000000000
dual-number derivative 3.307692307692307
SymPy exact            3.307692307692307
central difference     3.307692307674692
```

The dual-number derivative matches SymPy's exact value to all fifteen printed digits, because it applies the product and quotient rules to exact derivatives at each step and only ordinary rounding remains. The central difference agrees to only about eleven digits, limited by its step size. And the dual-number code knows nothing about this particular function: any formula built from +, −, ×, ÷ and powers is differentiated automatically.

::: challenge Dual numbers [hard]
Write a class `Dual` with attributes `val` and `der`, constructed as `Dual(val, der=0.0)`, supporting `+`, `-` (binary and unary), `*` and `/` between two Duals and between a Dual and a plain number on either side, using the sum, product and quotient rules. Then write `derivative(f, x)` returning f′(x) by evaluating f at `Dual(x, 1.0)`.
```python starter
class Dual:
    def __init__(self, val, der=0.0):
        self.val, self.der = val, der
    def __add__(self, o):
        o = o if isinstance(o, Dual) else Dual(o)
        return Dual(self.val + o.val, self.der + o.der)
    def __mul__(self, o):
        o = o if isinstance(o, Dual) else Dual(o)
        return Dual(self.val * o.val, self.der * o.der)

def derivative(f, x):
    return f(Dual(x, 1.0)).der
```
```python solution
class Dual:
    def __init__(self, val, der=0.0):
        self.val, self.der = val, der
    @staticmethod
    def _wrap(o):
        return o if isinstance(o, Dual) else Dual(o)
    def __add__(self, o):
        o = Dual._wrap(o); return Dual(self.val + o.val, self.der + o.der)
    __radd__ = __add__
    def __neg__(self):
        return Dual(-self.val, -self.der)
    def __sub__(self, o):
        return self + (-Dual._wrap(o))
    def __rsub__(self, o):
        return Dual._wrap(o) - self
    def __mul__(self, o):
        o = Dual._wrap(o); return Dual(self.val * o.val, self.der * o.val + self.val * o.der)
    __rmul__ = __mul__
    def __truediv__(self, o):
        o = Dual._wrap(o); return Dual(self.val / o.val, (self.der * o.val - self.val * o.der) / o.val ** 2)
    def __rtruediv__(self, o):
        return Dual._wrap(o) / self

def derivative(f, x):
    return f(Dual(x, 1.0)).der
```
```python test
assert math.isclose(derivative(lambda t: t * t, 3.0), 6.0), "(x x)' = 2x: the product rule gives der*val + val*der, not der*der."
assert math.isclose(derivative(lambda t: 3 * t - 7, 2.0), 3.0), "Plain numbers on the left need __rmul__; subtraction needs __sub__."
assert math.isclose(derivative(lambda t: 1 / t, 2.0), -0.25), "1/x needs __rtruediv__ and the quotient rule: -1/x^2."
assert math.isclose(derivative(lambda t: -t * t + 1, 1.0), -2.0), "Unary minus."
_F = lambda t: (3 * t * t * t - 2 * t + 1) / (t * t + 1)
assert math.isclose(derivative(_F, 1.5), float(exact), rel_tol=1e-12), "The rational function from section 5, to full precision."
"SUCCESS: You built automatic differentiation from the product and quotient rules."
```
Hint: Product: Dual(a·c, b·c + a·d). Quotient: Dual(a/c, (b·c − a·d)/c²). Add `__radd__`, `__rmul__`, `__rsub__` and `__rtruediv__` so that `3 * t` and `1 / t` work, and `__neg__` for `-t`.
:::

## Reference: the product and quotient rules

- Product rule: (fg)′ = f′g + fg′. Not f′g′, which is the vanishing corner.
- Quotient rule: (f/g)′ = (f′g − fg′)/g².
- Revenue R = p·q(p): R′ = q + pq′; maximum where the elasticity pq′/q = −1.
- Average cost C(q)/q is lowest where marginal cost C′(q) equals average cost.
- Relative rates: (fg)′/(fg) = f′/f + g′/g; for quotients they subtract.
- Dual numbers a + bε with ε² = 0 carry exact derivatives through arithmetic: forward-mode automatic differentiation.

As a transfer task, extend the dual-number class with `__pow__` for whole-number powers and a `dsin` function (val sin a, der b cos a), then use it to differentiate x² sin x / (1 + x²) at x = 0.7 and check against SymPy. You will need the chain rule for sin, which is exactly the next lesson's subject.
