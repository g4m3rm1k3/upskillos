# Integration by substitution

Every probability calculation with a normal distribution, from exam grading to quality control on a production line, uses one table or one library function for the standard bell curve, however different the mean and spread. That works because of a change of variable: measuring in standard deviations from the mean turns every normal curve into the same one. The same idea, **integration by substitution**, finds antiderivatives by running the chain rule backwards, turns infinite intervals into finite ones, and can remove a singularity that would cripple a numerical method.

The [fundamental theorem](#/notebook-lab?lesson=math-fundamental-theorem) turned integration into finding antiderivatives. This lesson gives the first general technique for finding them: recognising the chain rule in reverse, changing the limits of a definite integral along with the variable, standardising the normal distribution, substituting to make numerical integration converge quickly, and trigonometric substitutions for circles and for infinite intervals.

Prerequisites: [the chain rule](#/notebook-lab?lesson=math-the-chain-rule), [the fundamental theorem of calculus](#/notebook-lab?lesson=math-fundamental-theorem) and [Riemann sums](#/notebook-lab?lesson=math-riemann-sums). Run the demos in order: the first one imports the libraries the rest use.

## 1. The chain rule in reverse

The chain rule says d/dx F(g(x)) = F′(g(x))·g′(x). Read backwards: an integrand of the form f(g(x))·g′(x) has antiderivative F(g(x)), where F′ = f. The practical recipe is to name the inner function u = g(x), so that du = g′(x) dx, and rewrite the integral entirely in u. For ∫2x cos(x²) dx, the inner function is u = x², whose derivative 2x is sitting right there; the integral becomes ∫cos u du = sin u = sin(x²).

The skill is spotting an inner function whose derivative appears as a factor, perhaps up to a constant. In ∫x/(1 + x²) dx, u = 1 + x² has du = 2x dx, so x dx = du/2 and the integral is ½ln(1 + x²). In ∫tan x dx = ∫sin x/cos x dx, u = cos x has du = −sin x dx, giving −ln|cos x|. Whatever the method, an antiderivative can always be checked by differentiating it, which is mechanical.

::: math
\[ \int f\big(g(x)\big)\,g'(x)\,dx = \int f(u)\,du = F(u) + C = F\big(g(x)\big) + C, \qquad u = g(x),\; du = g'(x)\,dx \]
In code: carry out three substitutions step by step in SymPy (rewrite in u, integrate, substitute back), check each answer by differentiating, and compare with SymPy's own `integrate`.
:::

Predict before running: for ∫x/(1 + x²) dx, which inner function u makes the integral simple, and what constant factor appears?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
from scipy.integrate import quad

x, u = sp.symbols("x u")
cases = [
    (2 * x * sp.cos(x ** 2), x ** 2, sp.cos(u)),
    (x / (1 + x ** 2), 1 + x ** 2, 1 / (2 * u)),
    (sp.tan(x), sp.cos(x), -1 / u),
]
for integrand, inner, in_u in cases:
    du_dx = sp.diff(inner, x)
    assert sp.simplify(in_u.subs(u, inner) * du_dx - integrand) == 0
    F_u = sp.integrate(in_u, u)
    F_x = F_u.subs(u, inner)
    check = sp.simplify(sp.diff(F_x, x) - integrand)
    print(f"integral of {str(integrand):14s}: u = {str(inner):10s} du = ({du_dx}) dx, integrand in u: {str(in_u):10s} -> {str(F_x):18s} derivative check: {check}, SymPy: {sp.integrate(integrand, x)}")
```

```output
integral of 2*x*cos(x**2) : u = x**2       du = (2*x) dx, integrand in u: cos(u)     -> sin(x**2)          derivative check: 0, SymPy: sin(x**2)
integral of x/(x**2 + 1)  : u = x**2 + 1   du = (2*x) dx, integrand in u: 1/(2*u)    -> log(x**2 + 1)/2    derivative check: 0, SymPy: log(x**2 + 1)/2
integral of tan(x)        : u = cos(x)     du = (-sin(x)) dx, integrand in u: -1/u       -> -log(cos(x))       derivative check: 0, SymPy: -log(cos(x))
```

Each rewrite in u is confirmed (the `assert` checks that f(u)·du/dx reproduces the integrand), and each answer differentiates back to the original: sin(x²), ½ln(x² + 1) and −ln(cos x). SymPy's own answers are identical. The logarithm of cos x needs an absolute value where cos x is negative; SymPy leaves that to the user, a reminder that formulas hold on intervals.

## 2. Definite integrals: change the limits too

In a definite integral, the limits belong to the variable. When x runs from a to b, u = g(x) runs from g(a) to g(b), so the substituted integral is ∫_{g(a)}^{g(b)} f(u) du, and there is no need to go back to x. Forgetting to change the limits, and evaluating F(u) at the old x-limits, is the most common substitution error, and it usually gives a plausible-looking wrong number.

For ∫₀^{√π} x sin(x²) dx, let u = x², so x dx = du/2, and the limits 0 and √π become 0 and π. The integral is ½∫₀^π sin u du = ½·2 = 1. Evaluating ½(−cos u) at the old limits 0 and √π instead gives about 0.60. The substitution need not even be increasing: if u decreases from g(a) to g(b), the new upper limit is smaller than the lower one, and the sign takes care of itself.

::: math
\[ \int_a^b f\big(g(x)\big)\,g'(x)\,dx = \int_{g(a)}^{g(b)} f(u)\,du, \qquad \int_0^{\sqrt\pi} x\sin(x^2)\,dx = \frac12\int_0^{\pi} \sin u\,du = 1 \]
In code: evaluate the integral with changed limits, with the mistaken old limits, and with `quad`, then do the same for ∫₀^{π/2} cos x · e^{sin x} dx with u = sin x.
:::

Predict before running: after substituting u = sin x in ∫₀^{π/2} cos x e^{sin x} dx, what are the new limits?

```python type
F = lambda uu: -0.5 * math.cos(uu)
right = F(math.pi) - F(0)
wrong = F(math.sqrt(math.pi)) - F(0)
num = quad(lambda t: t * math.sin(t * t), 0, math.sqrt(math.pi))[0]
print(f"x sin(x^2) on [0, sqrt(pi)]: changed limits {right:.6f}, old limits (wrong) {wrong:.6f}, quad {num:.6f}")
right2 = math.exp(1) - math.exp(0)
wrong2 = math.exp(math.pi / 2) - math.exp(0)
num2 = quad(lambda t: math.cos(t) * math.exp(math.sin(t)), 0, math.pi / 2)[0]
print(f"cos x e^(sin x) on [0, pi/2]: u from 0 to 1 gives {right2:.6f}, old limits (wrong) {wrong2:.6f}, quad {num2:.6f}")
```

```output
x sin(x^2) on [0, sqrt(pi)]: changed limits 1.000000, old limits (wrong) 0.600147, quad 1.000000
cos x e^(sin x) on [0, pi/2]: u from 0 to 1 gives 1.718282, old limits (wrong) 3.810477, quad 1.718282
```

With the limits changed, both integrals come out right, 1 and e − 1 ≈ 1.718282, as `quad` confirms. Keeping the old limits gives 0.60 and 3.81, wrong by a wide margin but not absurd, which is why the error survives into homework and code. The rule is simple: once the integrand is written in u, the limits must be values of u.

## 3. Linear substitutions and the normal distribution

The simplest substitution, u = ax + b, has du = a dx, so ∫f(ax + b) dx = F(ax + b)/a: stretching the graph horizontally by 1/a divides the area by a. It is behind one of the most used calculations in statistics. A normal distribution with mean μ and standard deviation σ has density (1/(σ√(2π)))e^{−(x−μ)²/(2σ²)}, and the probability of landing between a and b is the integral of the density.

Substituting z = (x − μ)/σ, the **z-score**, gives dx = σ dz; the factor σ cancels the 1/σ in front, and every normal distribution becomes the standard one with μ = 0, σ = 1. One further substitution, t = z/√2, writes it with the error function from the fundamental theorem lesson. So one function, computed once to high accuracy, answers every normal probability question, for any mean and spread.

::: math
\[ \int f(ax + b)\,dx = \frac1a F(ax + b) + C, \qquad P(a < X < b) = \int_a^b \frac{e^{-(x-\mu)^2/(2\sigma^2)}}{\sigma\sqrt{2\pi}}\,dx = \frac12\Big[\operatorname{erf}\Big(\frac{b-\mu}{\sigma\sqrt2}\Big) - \operatorname{erf}\Big(\frac{a-\mu}{\sigma\sqrt2}\Big)\Big] \]
In code: bolts are made with lengths normally distributed, mean 50.0 mm and standard deviation 0.2 mm; compute the share within the tolerance 49.7 to 50.3 mm by integrating the density with `quad` and by the erf formula, and the share within one, two and three standard deviations.
:::

Predict before running: what share of bolts lies within two standard deviations of the mean?

```python type
mu, sigma = 50.0, 0.2
density = lambda t: math.exp(-(t - mu) ** 2 / (2 * sigma ** 2)) / (sigma * math.sqrt(2 * math.pi))
def normal_share(a, b):
    return 0.5 * (math.erf((b - mu) / (sigma * math.sqrt(2))) - math.erf((a - mu) / (sigma * math.sqrt(2))))
print(f"within 49.7 to 50.3 mm: quad {quad(density, 49.7, 50.3)[0]:.6f}, erf formula {normal_share(49.7, 50.3):.6f}")
for k in (1, 2, 3):
    print(f"within {k} standard deviation(s): {normal_share(mu - k * sigma, mu + k * sigma):.4%}")
```

```output
within 49.7 to 50.3 mm: quad 0.866386, erf formula 0.866386
within 1 standard deviation(s): 68.2689%
within 2 standard deviation(s): 95.4500%
within 3 standard deviation(s): 99.7300%
```

Both methods give 0.866386: about 86.6% of bolts pass, since the tolerance is ±1.5 standard deviations. The familiar 68–95–99.7 rule appears directly: 68.27% within one standard deviation, 95.45% within two and 99.73% within three, the same for every normal distribution because of the substitution.

::: challenge Normal probabilities [easy]
Write `normal_prob(a, b, mu, sigma)` returning P(a < X < b) for a normal distribution with mean `mu` and standard deviation `sigma`, using `math.erf` and the substitution z = (x − μ)/σ.
```python starter
def normal_prob(a, b, mu, sigma):
    return 0.5 * (math.erf((b - mu) / math.sqrt(2)) - math.erf((a - mu) / math.sqrt(2)))
```
```python solution
def normal_prob(a, b, mu, sigma):
    s = sigma * math.sqrt(2)
    return 0.5 * (math.erf((b - mu) / s) - math.erf((a - mu) / s))
```
```python test
assert abs(normal_prob(-1, 1, 0, 1) - 0.6826894921370859) < 1e-12, "Standard normal within one standard deviation: 68.27%."
assert abs(normal_prob(49.7, 50.3, 50.0, 0.2) - 0.8663855974622838) < 1e-12, "The bolts: +-1.5 standard deviations."
assert abs(normal_prob(100, 130, 100, 15) - 0.4772498680518208) < 1e-12, "IQ-style scores: from the mean to two standard deviations above."
"SUCCESS: You standardised a normal distribution by substitution."
```
Hint: The substitution divides x − μ by σ before anything else. The starter forgets σ, so it only works when σ = 1.
:::

## 4. Substituting to help a computer

Substitution is as useful for numerical integration as for formulas. The integral ∫₀¹ cos x/√x dx is finite, but the integrand blows up at 0. A midpoint sum still converges, because it never evaluates at 0, but slowly: the first strip alone, with a sample at h/2, misjudges an area of order √h, so the error shrinks only like 1/√n. A million strips give about three digits.

The substitution x = u², dx = 2u du, cancels the singularity: cos x/√x dx becomes cos(u²)/u · 2u du = 2cos(u²) du, smooth on [0, 1]. Now the midpoint rule has its usual h² error, and a thousand strips give about seven digits. Library routines use the same idea internally; for example, the tanh-sinh method substitutes to make integrands vanish rapidly at both ends. When a numerical integral converges unexpectedly slowly, look for a singularity and a substitution that removes it.

::: math
\[ \int_0^1 \frac{\cos x}{\sqrt x}\,dx \;\overset{x = u^2}{=}\; \int_0^1 2\cos(u^2)\,du, \qquad \text{midpoint error: } \sim \frac{1}{\sqrt n} \text{ before}, \quad \sim \frac{1}{n^2} \text{ after} \]
In code: compute the midpoint sum of both forms for n = 10, 100, 1000 and 10,000, and compare the errors against `quad`'s value.
:::

Predict before running: with n = 1000, how many correct digits does each form give?

```python type
exact = quad(lambda t: 2 * math.cos(t * t), 0, 1, epsabs=1e-14)[0]
print(f"reference value {exact:.12f}")
for n in (10, 100, 1000, 10000):
    h = 1 / n
    mids = (np.arange(n) + 0.5) * h
    direct = np.sum(np.cos(mids) / np.sqrt(mids)) * h
    smooth = np.sum(2 * np.cos(mids ** 2)) * h
    print(f"n = {n:5d}: direct midpoint error {abs(direct - exact):.2e}, after x = u^2: {abs(smooth - exact):.2e}")
```

```output
reference value 1.809048475801
n =    10: direct midpoint error 1.91e-01, after x = u^2: 1.40e-03
n =   100: direct midpoint error 6.05e-02, after x = u^2: 1.40e-05
n =  1000: direct midpoint error 1.91e-02, after x = u^2: 1.40e-07
n = 10000: direct midpoint error 6.05e-03, after x = u^2: 1.40e-09
```

The direct sum's error falls only by about √10 ≈ 3.2 each time n grows tenfold, leaving about 0.02 at n = 1000 and still about 0.006 at n = 10,000. After the substitution the error falls a hundredfold each time, about 10⁻⁷ at n = 1000. The two forms are the same integral; only the second suits the midpoint rule.

::: challenge Remove the singularity [medium]
Write `integrate_over_sqrt(f, n)` that returns ∫₀¹ f(x)/√x dx for a smooth f, using the substitution x = u² and then a midpoint sum with n strips in u. It must reach an error below 1e-6 with n = 1000.
```python starter
def integrate_over_sqrt(f, n):
    h = 1 / n
    mids = (np.arange(n) + 0.5) * h
    return np.sum(f(mids) / np.sqrt(mids)) * h
```
```python solution
def integrate_over_sqrt(f, n):
    h = 1 / n
    mids = (np.arange(n) + 0.5) * h
    return np.sum(2 * f(mids ** 2)) * h
```
```python test
_ref = quad(lambda t: 2 * math.cos(t * t), 0, 1, epsabs=1e-14)[0]
assert abs(integrate_over_sqrt(np.cos, 1000) - _ref) < 1e-6, "cos x / sqrt x: after x = u^2 the midpoint rule converges fast."
assert abs(integrate_over_sqrt(np.ones_like, 1000) - 2.0) < 1e-6, "1/sqrt x integrates to 2 on [0, 1]."
assert abs(integrate_over_sqrt(np.exp, 1000) - quad(lambda t: 2 * math.exp(t * t), 0, 1)[0]) < 1e-6, "e^x / sqrt x."
"SUCCESS: You removed a singularity by substitution."
```
Hint: With x = u², f(x)/√x · dx becomes f(u²)/u · 2u du = 2f(u²) du. Sample that smooth function at the midpoints in u.
:::

## 5. Trigonometric substitution: circles and infinite intervals

When an integrand contains √(1 − x²), the substitution x = sin θ uses the identity 1 − sin²θ = cos²θ to remove the root. Then dx = cos θ dθ and √(1 − x²) dx = cos²θ dθ. That gives the area of a circle: a quarter of the unit disc is ∫₀¹ √(1 − x²) dx = ∫₀^{π/2} cos²θ dθ = π/4. The same substitution, stretched to x = a sin θ, gives an ellipse its area πab, and handles integrals in orbital mechanics and optics.

The substitution x = tan θ uses 1 + tan²θ = sec²θ instead. It also maps the infinite interval [0, ∞) to the finite [0, π/2). So ∫₀^∞ dx/(1 + x²) becomes ∫₀^{π/2} dθ = π/2, and a numerical method that needs a finite interval can integrate to infinity. A quick alternative, cutting the integral off at some large x, always leaves the tail behind; for 1/(1 + x²) cutting at 100 loses 0.01, far more than the rounding error of any sensible rule.

::: math
\[ x = \sin\theta: \int_0^1 \sqrt{1 - x^2}\,dx = \int_0^{\pi/2} \cos^2\theta\,d\theta = \frac\pi4, \qquad x = \tan\theta: \int_0^\infty f(x)\,dx = \int_0^{\pi/2} f(\tan\theta)\sec^2\theta\,d\theta \]
In code: compute the quarter-circle area both ways with `quad`, then integrate 1/(1 + x²) and e^{−x} over [0, ∞) by the tan substitution with a midpoint sum, and compare with cutting off at x = 100.
:::

Predict before running: after x = tan θ, what does the integrand 1/(1 + x²) become?

```python type
quarter_x = quad(lambda t: math.sqrt(1 - t * t), 0, 1)[0]
quarter_theta = quad(lambda th: math.cos(th) ** 2, 0, math.pi / 2)[0]
print(f"quarter circle: in x {quarter_x:.10f}, in theta {quarter_theta:.10f}, pi/4 = {math.pi / 4:.10f}")
n = 1000
h = (math.pi / 2) / n
th = (np.arange(n) + 0.5) * h
for name, fn, exact in (("1/(1+x^2)", lambda t: 1 / (1 + t * t), math.pi / 2), ("exp(-x)", lambda t: np.exp(-t), 1.0)):
    via_tan = np.sum(fn(np.tan(th)) / np.cos(th) ** 2) * h
    hx = 100 / n
    cut = np.sum(fn((np.arange(n) + 0.5) * hx)) * hx
    print(f"{name:10s}: tan substitution error {abs(via_tan - exact):.2e}, cut off at 100 error {abs(cut - exact):.2e}")
```

```output
quarter circle: in x 0.7853981634, in theta 0.7853981634, pi/4 = 0.7853981634
1/(1+x^2) : tan substitution error 0.00e+00, cut off at 100 error 1.00e-02
exp(-x)   : tan substitution error 1.03e-07, cut off at 100 error 4.17e-04
```

Both forms of the quarter-circle area give π/4 to all ten digits. With x = tan θ, the integrand 1/(1 + tan²θ)·sec²θ is exactly 1, so the midpoint sum is exact up to rounding. For e^{−x} the transformed integrand is smooth and the error is tiny. Cutting off at 100 with the same thousand points loses the tail of 1/(1 + x²), an error of 0.01, and for e^{−x} its strips of width 0.1 are too coarse near 0.

::: challenge Integrate to infinity [medium]
Write `integrate_to_infinity(f, n=2000)` returning ∫₀^∞ f(x) dx using the substitution x = tan θ and a midpoint sum with n strips on [0, π/2]. Assume f accepts NumPy arrays and decays fast enough for the integral to exist.
```python starter
def integrate_to_infinity(f, n=2000):
    h = 100 / n
    mids = (np.arange(n) + 0.5) * h
    return np.sum(f(mids)) * h
```
```python solution
def integrate_to_infinity(f, n=2000):
    h = (math.pi / 2) / n
    th = (np.arange(n) + 0.5) * h
    return np.sum(f(np.tan(th)) / np.cos(th) ** 2) * h
```
```python test
assert abs(integrate_to_infinity(lambda t: 1 / (1 + t * t)) - math.pi / 2) < 1e-9, "1/(1 + x^2): the tail beyond 100 is 0.01, too much to cut off."
assert abs(integrate_to_infinity(lambda t: 1 / (1 + t * t) ** 2) - math.pi / 4) < 1e-6, "1/(1 + x^2)^2 integrates to pi/4."
assert abs(integrate_to_infinity(lambda t: np.exp(-t * t)) - math.sqrt(math.pi) / 2) < 1e-6, "Half the Gaussian integral: sqrt(pi)/2."
"SUCCESS: You integrated over an infinite interval by substitution."
```
Hint: x = tan θ gives dx = sec²θ dθ = dθ/cos²θ, and x runs from 0 to ∞ as θ runs from 0 to π/2.
:::

## Reference: substitution

- ∫f(g(x))g′(x) dx = F(g(x)) + C: let u = g(x), du = g′(x) dx; check by differentiating.
- Definite integrals: change the limits to g(a) and g(b), and stay in u.
- Linear: ∫f(ax + b) dx = F(ax + b)/a; z = (x − μ)/σ standardises every normal distribution; P = ½[erf((b − μ)/(σ√2)) − erf((a − μ)/(σ√2))].
- Numerical: x = u² removes a 1/√x singularity, turning 1/√n convergence into 1/n².
- Trigonometric: x = sin θ for √(1 − x²); x = tan θ for 1 + x² and to map [0, ∞) to [0, π/2).

As a transfer task, the time a battery lasts is modelled by the density f(t) = (t/θ²)e^{−t/θ} for t ≥ 0, with θ = 2 years. Use the substitution u = t/θ to show that the total probability is 1 and that the result does not depend on θ, compute the probability that a battery lasts more than 5 years (with the tan substitution and with an antiderivative), and find the average lifetime ∫t f(t) dt. The next lesson reverses the product rule: integration by parts.
