# The derivative and its basic rules

A phone's GPS records your position every second. From those positions, the app shows your speed, which is the rate at which position changes. A spreadsheet of a factory's costs shows the total cost of making 1,000 widgets; the manager wants to know the cost of making one more. Both ask for a **derivative**: the instantaneous rate of change of one quantity with respect to another. It is the central idea of differential calculus, and the rules for computing it turn every polynomial into a problem you can solve by hand.

[The derivative appears](#/notebook-lab?lesson=math-the-derivative-appears) introduced the derivative through shrinking secant lines and used the power rule. With [limits](#/notebook-lab?lesson=math-limits) and [continuity](#/notebook-lab?lesson=math-continuity) now in place, this lesson defines the derivative precisely and studies where it fails to exist. It proves the basic rules (constant, sum, constant multiple and power), then turns to computation: how accurate finite differences are, why the step size cannot simply be made tiny, and why differentiating measured data amplifies noise.

Prerequisites: [limits](#/notebook-lab?lesson=math-limits), [continuity](#/notebook-lab?lesson=math-continuity) and [the derivative appears](#/notebook-lab?lesson=math-the-derivative-appears). Run the demos in order: the first one imports the libraries the rest use.

## 1. The derivative as a limit

The slope of the secant line through (a, f(a)) and (a + h, f(a + h)) is the **difference quotient** (f(a + h) − f(a))/h, the average rate of change over a step of size h. The derivative f′(a) is its limit as h → 0, when that limit exists. Geometrically it is the slope of the **tangent line** y = f(a) + f′(a)(x − a), the straight line that best matches the curve near a. Leibniz's notation df/dx records where it came from: a ratio of tiny changes.

For f(x) = x², the difference quotient is ((a + h)² − a²)/h = (2ah + h²)/h = 2a + h, which tends to 2a. The algebra cancels the h in the denominator before taking the limit, exactly as in the 0/0 examples of the last lesson. Applying the definition at every a gives a new function, the **derivative function** f′(x) = 2x, which reports the slope everywhere at once.

::: math
\[ f'(a) = \lim_{h\to0}\frac{f(a+h)-f(a)}{h}, \qquad \text{tangent: } y = f(a) + f'(a)(x-a), \qquad \frac{(a+h)^2-a^2}{h} = 2a + h \to 2a \]
- $h$: the step; the difference quotient is the slope of a secant line. $f'$, $\frac{df}{dx}$ and $\frac{d}{dx}f$ all mean the same thing.
In code: take the limit of the difference quotient symbolically for x² and x³, then plot secant lines with shrinking h converging to the tangent of x² at a = 1.
:::

Predict before running: what is the slope of the secant line of x² from a = 1 with h = 0.5?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt

x, h, a = sp.symbols("x h a")
for f in (x ** 2, x ** 3, 1 / x):
    dq = sp.cancel((f.subs(x, a + h) - f.subs(x, a)) / h)
    print(f"f = {f}: difference quotient {dq},  limit as h -> 0: {sp.limit(dq, h, 0)}")
xs = np.linspace(-0.5, 2.5, 200)
plt.plot(xs, xs ** 2, "k", label="x^2")
for hv in (1.0, 0.5, 0.1):
    slope = ((1 + hv) ** 2 - 1) / hv
    print(f"h = {hv}: secant slope {slope:.6g}")
    plt.plot(xs, 1 + slope * (xs - 1), "--", label=f"secant h = {hv}")
plt.plot(xs, 1 + 2 * (xs - 1), "r", label="tangent, slope 2"); plt.ylim(-1, 6); plt.legend()
plt.show()
```

```output
f = x**2: difference quotient 2*a + h,  limit as h -> 0: 2*a
f = x**3: difference quotient 3*a**2 + 3*a*h + h**2,  limit as h -> 0: 3*a**2
f = 1/x: difference quotient -1/(a**2 + a*h),  limit as h -> 0: -1/a**2
h = 1.0: secant slope 3
h = 0.5: secant slope 2.5
h = 0.1: secant slope 2.1
```

The difference quotient of x² simplifies to 2a + h, with limit 2a; for x³ it is 3a² + 3ah + h², with limit 3a²; for 1/x it is −1/(a² + ah), with limit −1/a². The secant slopes from a = 1 are 3, 2.5 and 2.1 for h = 1, 0.5 and 0.1: exactly 2 + h, closing in on the tangent's slope of 2. In the plot, the dashed secants pivot towards the red tangent line as h shrinks.

## 2. Where derivatives do not exist

A function is **differentiable** at a when that limit exists. Differentiability is stronger than continuity: every differentiable function is continuous (if the difference quotient has a limit, f(a + h) − f(a) = h × quotient must tend to 0), but continuous functions can fail to be differentiable. At a **corner**, like |x| at 0, the left and right difference quotients approach different values, −1 and +1. At a **vertical tangent**, like the cube root ∛x at 0, the quotient grows without bound. And some continuous functions, built from infinitely many wiggles, have corners everywhere and a derivative nowhere.

These cases matter in practice. The ReLU function max(0, x), the most used building block of neural networks, has a corner at 0; training software just picks one of the one-sided slopes there. Absolute-value penalties in statistics (as in lasso regression) have corners that are the very reason they produce exact zeros. And any physical model with a sudden switch has a corner where rates jump.

::: math
\[ f \text{ differentiable at } a \Rightarrow f \text{ continuous at } a, \qquad |x|: \lim_{h\to0^-}\frac{|h|}{h} = -1 \ne 1 = \lim_{h\to0^+}\frac{|h|}{h}, \qquad \frac{\sqrt[3]{h}}{h} = h^{-2/3}\to\infty \]
- One-sided derivatives: the left and right limits of the difference quotient. A derivative exists only when both exist and agree.
In code: compute the left and right difference quotients at 0 for |x|, ∛x and x|x| for shrinking h, and decide which are differentiable there.
:::

Predict before running: x|x| looks like a parabola bent downward on the left. Does it have a derivative at 0?

```python type
cbrt = lambda t: math.copysign(abs(t) ** (1 / 3), t)
tests = [("|x|", abs), ("cbrt(x)", cbrt), ("x|x|", lambda t: t * abs(t))]
for name, f in tests:
    rows = []
    for hv in (1e-2, 1e-4, 1e-6):
        left = (f(0) - f(-hv)) / hv; right = (f(hv) - f(0)) / hv
        rows.append(f"h={hv:g}: left {left:+.4g}, right {right:+.4g}")
    print(f"{name:8s} " + ";  ".join(rows))
```

```output
|x|      h=0.01: left -1, right +1;  h=0.0001: left -1, right +1;  h=1e-06: left -1, right +1
cbrt(x)  h=0.01: left +21.54, right +21.54;  h=0.0001: left +464.2, right +464.2;  h=1e-06: left +1e+04, right +1e+04
x|x|     h=0.01: left +0.01, right +0.01;  h=0.0001: left +0.0001, right +0.0001;  h=1e-06: left +1e-06, right +1e-06
```

For |x| the left quotient is −1 and the right is +1 at every h: a corner, with no derivative. For ∛x both quotients grow as h shrinks, reaching 10⁴ at h = 10⁻⁶: a vertical tangent, also no derivative. For x|x| both quotients equal ±h and shrink to 0 together, so x|x| is differentiable at 0 with derivative 0, even though its formula involves |x|: the corner of |x| has been flattened by the extra factor of x.

::: challenge Detect a corner [medium]
Write `one_sided(f, a, h=1e-6)` returning the pair (left, right) of one-sided difference quotients (f(a) − f(a − h))/h and (f(a + h) − f(a))/h. Then write `differentiable(f, a, tol=1e-3)` returning `True` only if two things hold: at h = 10⁻⁶ the left and right quotients differ by less than tol (no corner), and the right quotient at h = 10⁻⁶ differs by less than tol from the right quotient at h = 10⁻⁴ (the slope has settled rather than growing, so there is no vertical tangent). Return `False` if any quotient is not finite.
```python starter
def one_sided(f, a, h=1e-6):
    return (f(a + h) - f(a)) / h, (f(a + h) - f(a)) / h

def differentiable(f, a, tol=1e-3):
    left, right = one_sided(f, a)
    return abs(left - right) < tol
```
```python solution
def one_sided(f, a, h=1e-6):
    return (f(a) - f(a - h)) / h, (f(a + h) - f(a)) / h

def differentiable(f, a, tol=1e-3):
    left, right = one_sided(f, a, 1e-6)
    _, right_coarse = one_sided(f, a, 1e-4)
    if not all(math.isfinite(v) for v in (left, right, right_coarse)):
        return False
    return abs(left - right) < tol and abs(right - right_coarse) < tol
```
```python test
_l, _r = one_sided(abs, 0)
assert math.isclose(_l, -1) and math.isclose(_r, 1), "The left quotient uses f(a) - f(a - h): for |x| at 0 it is -1."
assert differentiable(lambda t: t * t, 3) is True, "x^2 is differentiable everywhere."
assert differentiable(abs, 0) is False, "A corner: the one-sided slopes disagree."
assert differentiable(abs, 2) is True, "Away from 0, |x| is a straight line."
assert differentiable(lambda t: math.copysign(abs(t) ** 0.25, t), 0) is False, "A vertical tangent: both sides agree but the slope keeps growing as h shrinks (about 1e3 at h = 1e-4, 3e4 at h = 1e-6)."
assert differentiable(lambda t: t * abs(t), 0) is True, "x|x| is differentiable at 0."
"SUCCESS: You detected corners and vertical tangents from one-sided slopes."
```
Hint: The left quotient looks backwards from a: (f(a) − f(a − h))/h. A vertical tangent fools a left-versus-right comparison, because both sides are equally steep; compare the right quotient at two step sizes to see whether it is settling or still growing.
:::

## 3. The basic rules, and why they hold

Four rules cover all polynomials. The derivative of a constant is 0, because a constant does not change. Derivatives respect sums and constant multiples, (f + g)′ = f′ + g′ and (cf)′ = cf′, because the difference quotient of a sum is the sum of the difference quotients, and limits respect sums. And the **power rule**: (xⁿ)′ = nxⁿ⁻¹.

For a positive whole number n, the power rule comes from the binomial theorem. Expand (x + h)ⁿ = xⁿ + nxⁿ⁻¹h + (terms with h² or higher). Subtract xⁿ, divide by h, and every remaining term except nxⁿ⁻¹ still contains a factor h, so it vanishes in the limit. The rule holds for every real exponent, which later lessons prove with the chain rule and logarithms: (√x)′ = ½x^{−1/2} and (1/x)′ = −x⁻², matching section 1. Together, the rules differentiate any polynomial term by term.

::: math
\[ (c)' = 0, \qquad (f+g)' = f'+g', \qquad (cf)' = cf', \qquad \frac{(x+h)^n - x^n}{h} = nx^{n-1} + \binom n2x^{n-2}h + \cdots + h^{n-1} \;\to\; nx^{n-1} \]
- The power rule \( (x^n)' = nx^{n-1} \) holds for every real n (proved for whole n here).
In code: expand the difference quotient of x⁵ to see the vanishing terms, check the power rule for fractional and negative exponents with SymPy, and differentiate a polynomial term by term.
:::

Predict before running: what is the derivative of 4x³ − 2x + 7 at x = 2?

```python type
dq5 = sp.expand(((x + h) ** 5 - x ** 5) / h)
print("difference quotient of x^5:", dq5)
print("limit:", sp.limit(dq5, h, 0))
for n in (sp.Rational(1, 2), -1, sp.Rational(-3, 2), sp.pi):
    print(f"d/dx x^({n}) = {sp.diff(x ** n, x)}   power rule says {n * x ** (n - 1)}")
p = 4 * x ** 3 - 2 * x + 7
print("p'(x) =", sp.diff(p, x), "  p'(2) =", sp.diff(p, x).subs(x, 2))
```

```output
difference quotient of x^5: h**4 + 5*h**3*x + 10*h**2*x**2 + 10*h*x**3 + 5*x**4
limit: 5*x**4
d/dx x^(1/2) = 1/(2*sqrt(x))   power rule says 1/(2*sqrt(x))
d/dx x^(-1) = -1/x**2   power rule says -1/x**2
d/dx x^(-3/2) = -3/(2*x**(5/2))   power rule says -3/(2*x**(5/2))
d/dx x^(pi) = pi*x**pi/x   power rule says pi*x**(-1 + pi)
p'(x) = 12*x**2 - 2   p'(2) = 46
```

The expanded quotient of x⁵ is 5x⁴ + 10x³h + 10x²h² + 5xh³ + h⁴: every term after the first carries a power of h and disappears in the limit, leaving 5x⁴. SymPy confirms the power rule for exponents ½, −1, −3/2 and even π. Term by term, 4x³ − 2x + 7 has derivative 12x² − 2, which is 46 at x = 2: the constant 7 contributes nothing.

::: challenge Differentiate a polynomial [easy]
Write `poly_derivative(coeffs)` where `coeffs` lists a polynomial's coefficients from the constant term up: [c₀, c₁, c₂, …] means c₀ + c₁x + c₂x² + …. Return the derivative's coefficients in the same order, as a list. The derivative of a constant is [0]. Use the power rule term by term; do not use SymPy or NumPy's polynomial helpers.
```python starter
def poly_derivative(coeffs):
    return [k * c for k, c in enumerate(coeffs)]
```
```python solution
def poly_derivative(coeffs):
    d = [k * c for k, c in enumerate(coeffs)][1:]
    return d if d else [0]
```
```python test
assert "sp." not in _source and "polyder" not in _source, "Apply the power rule yourself."
assert poly_derivative([7, -2, 0, 4]) == [-2, 0, 12], "4x^3 - 2x + 7 has derivative 12x^2 - 2. The constant term disappears, so drop the first entry."
assert poly_derivative([5]) == [0], "The derivative of a constant is 0."
assert poly_derivative([0, 1]) == [1], "The derivative of x is 1."
assert poly_derivative([1, 1, 1, 1, 1]) == [1, 2, 3, 4], "1 + x + x^2 + x^3 + x^4."
"SUCCESS: You differentiated polynomials term by term."
```
Hint: The term cₖxᵏ becomes k·cₖxᵏ⁻¹, so the new list's entry k − 1 is k·cₖ. Multiplying by k is right, but the constant term's 0 must be removed so the powers shift down by one.
:::

## 4. Finite differences: the step size cannot be tiny

When f is a black box, such as a simulation or a measured process, the derivative must be estimated from values. The **forward difference** (f(x + h) − f(x))/h has an error proportional to h, because the next term of the expansion is ½f″(x)h. The **central difference** (f(x + h) − f(x − h))/(2h) is much better: the h² terms cancel by symmetry, leaving an error proportional to h².

So why not take h = 10⁻¹⁵? Because of rounding. f(x + h) and f(x) agree in almost all their digits, and their difference keeps only the few digits where they differ: a relative rounding error of about ε ≈ 10⁻¹⁶ in f becomes an error of about ε/h in the quotient. The total error is truncation (shrinking with h) plus rounding (growing as h shrinks), and it is smallest in between: about h ≈ √ε ≈ 10⁻⁸ for forward differences and h ≈ ε^{1/3} ≈ 10⁻⁵ for central ones. Plotted on log–log axes, the error makes a V.

::: math
\[ \frac{f(x+h)-f(x)}{h} = f'(x) + \tfrac12 f''(x)h + \cdots, \qquad \frac{f(x+h)-f(x-h)}{2h} = f'(x) + \tfrac16 f'''(x)h^2 + \cdots, \qquad \text{rounding} \approx \frac{\varepsilon|f|}{h} \]
- Best h: about √ε ≈ 1.5 × 10⁻⁸ (forward), about ε^{1/3} ≈ 6 × 10⁻⁶ (central), scaled by the size of x.
In code: estimate the derivative of eˣ at x = 1 with both formulas for h from 10⁻¹ to 10⁻¹⁵, and plot the errors on log–log axes.
:::

Predict before running: which step size gives the central difference its smallest error, and about how small?

```python type
hs = 10.0 ** -np.arange(1, 16, 0.25)
exact = math.e
fwd = np.array([abs((math.exp(1 + hv) - math.exp(1)) / hv - exact) for hv in hs])
cen = np.array([abs((math.exp(1 + hv) - math.exp(1 - hv)) / (2 * hv) - exact) for hv in hs])
print(f"forward: best h {hs[fwd.argmin()]:.1e}, error {fwd.min():.1e};  central: best h {hs[cen.argmin()]:.1e}, error {cen.min():.1e}")
print(f"at h = 1e-15: forward error {fwd[-1]:.1e}, central error {cen[-1]:.1e}")
plt.loglog(hs, fwd, ".-", label="forward"); plt.loglog(hs, cen, ".-", label="central")
plt.xlabel("step h"); plt.ylabel("error"); plt.legend(); plt.title("truncation falls, rounding rises")
plt.show()
```

```output
forward: best h 1.0e-08, error 6.6e-09;  central: best h 3.2e-06, error 3.3e-11
at h = 1e-15: forward error 2.3e+00, central error 1.0e+00
```

The forward difference does best near h ≈ 10⁻⁸, with an error around 10⁻⁸: only about half the digits are right. The central difference does best near h ≈ 10⁻⁵ to 10⁻⁶ with an error around 10⁻¹¹, three digits better. At h = 10⁻¹⁵ both are wrong in the first or second digit, swamped by rounding. The plot shows the V: on the right, truncation error falls with slope 1 (forward) or 2 (central); on the left, rounding error rises with slope −1 for both.

## 5. Differentiating noisy data

Measured data make the rounding problem far worse. A GPS position might be accurate to 3 metres, so each reading carries noise of about 3 m. Speed from positions one second apart, (x₂ − x₁)/1 s, has noise of several metres per second, and from positions 0.1 s apart, ten times more: dividing a difference of noisy numbers by a small step amplifies the noise by 1/h. Differentiation is the classic **ill-conditioned** operation, the opposite of integration, which averages noise away.

The cure is to smooth before or while differentiating: use a wider step, average several readings, or fit a smooth curve locally and differentiate the fit. The **Savitzky–Golay filter** does the last of these, fitting a low-degree polynomial in a sliding window by least squares, an application of [least squares](#/notebook-lab?lesson=math-least-squares). There is always a trade-off: wider windows remove more noise but blur genuine changes in speed.

::: math
\[ \frac{(x_{k+1} + \eta_{k+1}) - (x_k + \eta_k)}{h} = \frac{x_{k+1}-x_k}{h} + \frac{\eta_{k+1}-\eta_k}{h}, \qquad \text{noise in the estimate} \approx \frac{\sqrt2\,\sigma}{h} \]
- $\eta_k$: measurement noise with standard deviation σ; $h$: the time between readings.
In code: simulate positions of a runner sampled 10 times a second with 0.5 m noise, estimate speed by plain differences, by differences 2 s apart, and with a Savitzky–Golay filter, and compare each with the true speed.
:::

Predict before running: positions have noise of 0.5 m and readings are 0.1 s apart. Roughly how large is the noise in speed from neighbouring readings?

```python type
from scipy.signal import savgol_filter
rng = np.random.default_rng(1)
dt = 0.1; t = np.arange(0, 60, dt)
true_speed = 3 + 0.8 * np.sin(2 * np.pi * t / 30)
pos = np.cumsum(true_speed) * dt
meas = pos + rng.normal(0, 0.5, len(t))
naive = np.diff(meas) / dt
wide = (meas[20:] - meas[:-20]) / (20 * dt)
sg = savgol_filter(meas, window_length=41, polyorder=2, deriv=1, delta=dt)
rmse = lambda est, ref: math.sqrt(np.mean((est - ref) ** 2))
print(f"neighbouring differences: rms error {rmse(naive, true_speed[1:]):.2f} m/s (predicted sqrt(2)*0.5/0.1 = {math.sqrt(2) * 0.5 / dt:.2f})")
print(f"differences 2 s apart:    rms error {rmse(wide, true_speed[10:-10]):.3f} m/s")
print(f"Savitzky-Golay, 4 s window: rms error {rmse(sg[20:-20], true_speed[20:-20]):.3f} m/s")
plt.plot(t[1:], naive, ".", alpha=0.2, label="neighbouring differences"); plt.plot(t[20:-20], sg[20:-20], label="Savitzky-Golay")
plt.plot(t, true_speed, "k", label="true speed"); plt.ylim(-5, 11); plt.legend(); plt.xlabel("time (s)")
plt.show()
```

```output
neighbouring differences: rms error 6.89 m/s (predicted sqrt(2)*0.5/0.1 = 7.07)
differences 2 s apart:    rms error 0.341 m/s
Savitzky-Golay, 4 s window: rms error 0.051 m/s
```

Differences of neighbouring readings have an rms error of about 7 m/s, matching the prediction √2 × 0.5/0.1 ≈ 7.1, more than double the runner's actual speed: useless. Differences 2 s apart cut the error to around a third of a metre per second, and the Savitzky–Golay filter, fitting parabolas over a 4-second window, does far better, about 0.05 m/s, while following the speed's ups and downs. In the plot, the raw estimates are a cloud; the filtered curve tracks the true speed.

::: challenge Choose the step for a central difference [medium]
Write `central_derivative(f, x)` estimating f′(x) by a central difference with step h = ε^{1/3} · max(1, |x|), where ε = `np.finfo(float).eps`. Scaling by |x| keeps the relative step sensible for large x. Also make sure x + h and x − h are exactly representable differences: compute `h = (x + h) - x` after choosing h, a standard trick that removes one source of rounding.
```python starter
def central_derivative(f, x):
    h = 1e-12
    return (f(x + h) - f(x - h)) / (2 * h)
```
```python solution
def central_derivative(f, x):
    eps = np.finfo(float).eps
    h = eps ** (1 / 3) * max(1.0, abs(x))
    h = (x + h) - x
    return (f(x + h) - f(x - h)) / (2 * h)
```
```python test
assert abs(central_derivative(math.exp, 1.0) - math.e) < 1e-9, "e^x at 1: with h = eps^(1/3) the error is about 1e-11. A tiny h like 1e-12 is swamped by rounding."
assert abs(central_derivative(math.sin, 0.5) - math.cos(0.5)) < 1e-9, "sin at 0.5."
assert abs(central_derivative(lambda t: t ** 2, 1e6) - 2e6) / 2e6 < 1e-9, "At x = 1e6 the step must scale with |x|."
assert abs(central_derivative(math.log, 1e-3) - 1e3) / 1e3 < 1e-3, "Near zero the step stays at eps^(1/3), not smaller."
"SUCCESS: You chose a step size that balances truncation against rounding."
```
Hint: ε^{1/3} ≈ 6 × 10⁻⁶. Multiply by max(1, |x|), then replace h with (x + h) − x so the step is exactly what the computer used.
:::

## Reference: the derivative and its basic rules

- f′(a) = lim_{h→0} (f(a + h) − f(a))/h, the slope of the tangent line y = f(a) + f′(a)(x − a).
- Differentiable ⇒ continuous, not the reverse: corners (|x|), vertical tangents (∛x).
- Rules: (c)′ = 0, (f + g)′ = f′ + g′, (cf)′ = cf′, (xⁿ)′ = nxⁿ⁻¹ for every real n.
- Forward difference error ∝ h, central ∝ h²; rounding adds ε/h. Best h ≈ √ε (forward), ε^{1/3} (central).
- Differentiating noisy data amplifies noise by 1/h; smooth first (wider steps, Savitzky–Golay).

As a transfer task, a factory's total cost of making q units is C(q) = 5000 + 12q − 0.01q² + 0.00002q³. Find the marginal cost C′(q) by the power rule, evaluate it at q = 100, 500 and 1000, and compare each with the actual cost of making one more unit, C(q + 1) − C(q). The next lesson extends the rules to products and quotients.
