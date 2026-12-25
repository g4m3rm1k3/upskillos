# Integration by parts

How long does a light bulb last on average, if you only know the fraction still working after each number of hours? Why does a square wave need many more harmonics to reproduce than a smooth sound, which is why sharp edges in images and audio compress badly? Why is 5! = ∫₀^∞ x⁵e^{−x} dx, and what does that let us say about "half factorial"? Each answer comes from one rule, the product rule for derivatives run backwards: **integration by parts**.

[Substitution](#/notebook-lab?lesson=math-substitution) reversed the chain rule. This lesson reverses the product rule: how to choose which factor to differentiate, repeating the rule to build reduction formulas and the factorial integral, integrals that return to themselves and are solved by algebra, boundary terms and expected values in probability, and how integrating by parts explains how fast Fourier coefficients shrink.

Prerequisites: [the product and quotient rules](#/notebook-lab?lesson=math-product-and-quotient-rules), [integration by substitution](#/notebook-lab?lesson=math-substitution) and [the fundamental theorem of calculus](#/notebook-lab?lesson=math-fundamental-theorem). Run the demos in order: the first one imports the libraries the rest use.

## 1. The product rule in reverse

The product rule says (uv)′ = u′v + uv′. Integrating both sides and rearranging gives ∫u v′ dx = uv − ∫u′v dx, usually written ∫u dv = uv − ∫v du. The rule does not finish an integral by itself; it trades one integral for another. It helps when differentiating u makes it simpler and integrating dv does not make it worse. For ∫x eˣ dx, take u = x (its derivative is 1) and dv = eˣ dx (its integral is still eˣ): the result is x eˣ − ∫eˣ dx = (x − 1)eˣ.

Choosing the other way round shows the danger. With u = eˣ and dv = x dx, the new integral is ∫(x²/2)eˣ dx, worse than the original. A rough guide for choosing u is the order **L**ogarithms, **I**nverse trigonometric functions, **A**lgebraic powers, **T**rigonometric functions, **E**xponentials (LIATE): pick u from as early in the list as possible. That is why ∫ln x dx is done with u = ln x and dv = dx, even though dv = dx looks like nothing at all: it gives x ln x − x.

::: math
\[ \int u\,dv = uv - \int v\,du, \qquad \int x e^x\,dx = x e^x - \int e^x\,dx = (x - 1)e^x + C, \qquad \int \ln x\,dx = x\ln x - x + C \]
In code: apply the rule step by step in SymPy for x eˣ, x sin x and ln x with a good choice of u, check each answer by differentiating, and show the integral left over after the bad choice for x eˣ.
:::

Predict before running: for ∫x sin x dx, which factor should be u?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
from scipy.integrate import quad

x = sp.symbols("x")
def by_parts(u, dv):
    du, v = sp.diff(u, x), sp.integrate(dv, x)
    leftover = sp.integrate(v * du, x)
    return sp.simplify(u * v - leftover), v * du
for u, dv in ((x, sp.exp(x)), (x, sp.sin(x)), (sp.log(x), sp.Integer(1))):
    result, left = by_parts(u, dv)
    check = sp.simplify(sp.diff(result, x) - u * dv)
    print(f"u = {str(u):6s} dv = {str(dv):6s}: leftover integrand {str(left):10s} result {str(result):26s} derivative check {check}")
_, bad_left = by_parts(sp.exp(x), x)
print("bad choice u = exp(x), dv = x dx leaves the integral of", bad_left)
```

```output
u = x      dv = exp(x): leftover integrand exp(x)     result (x - 1)*exp(x)             derivative check 0
u = x      dv = sin(x): leftover integrand -cos(x)    result -x*cos(x) + sin(x)         derivative check 0
u = log(x) dv = 1     : leftover integrand 1          result x*(log(x) - 1)             derivative check 0
bad choice u = exp(x), dv = x dx leaves the integral of x**2*exp(x)/2
```

With u = x, both x eˣ and x sin x leave an integral that is easy (eˣ and −cos x), and the results (x − 1)eˣ and sin x − x cos x differentiate back to the original integrands. For ln x, the leftover integrand is just 1, giving x ln x − x. The bad choice for x eˣ leaves x²eˣ/2, a higher power than before: each further step would make it worse, not better.

::: challenge A definite integral by parts [easy]
Write `x_exp_integral(a, b)` returning ∫ₐᵇ x eˣ dx exactly from the antiderivative found by parts (use `math.exp`, not numerical integration).
```python starter
def x_exp_integral(a, b):
    F = lambda t: t * math.exp(t)
    return F(b) - F(a)
```
```python solution
def x_exp_integral(a, b):
    F = lambda t: (t - 1) * math.exp(t)
    return F(b) - F(a)
```
```python test
assert abs(x_exp_integral(0, 1) - 1.0) < 1e-12, "On [0, 1]: (1 - 1)e - (0 - 1) = 1."
assert abs(x_exp_integral(-2, 3) - quad(lambda t: t * math.exp(t), -2, 3)[0]) < 1e-9, "Agrees with numerical integration."
assert "quad" not in _source, "Use the antiderivative, not numerical integration."
"SUCCESS: You used the antiderivative from integration by parts."
```
Hint: uv is only half of the rule: the leftover −∫v du = −∫eˣ dx subtracts another eˣ. The antiderivative is (x − 1)eˣ.
:::

## 2. Repeating the rule: reduction formulas and the factorial

Integrals of xⁿ times an exponential or a trigonometric function need n applications of the rule, each lowering the power by one. Doing it once in general gives a **reduction formula**. For Iₙ = ∫₀^∞ xⁿe^{−x} dx, take u = xⁿ and dv = e^{−x} dx. The boundary term xⁿ(−e^{−x}) is zero at both 0 and ∞, leaving Iₙ = n Iₙ₋₁. Since I₀ = 1, it follows that Iₙ = n!.

That integral makes sense for any n > −1, not just whole numbers, which defines the **gamma function**, Γ(s) = ∫₀^∞ x^{s−1}e^{−x} dx, with Γ(n + 1) = n!. Substituting x = t² turns Γ(½) into the bell-curve integral, so Γ(½) = √π, and "half factorial" (½)! = Γ(3/2) = √π/2 ≈ 0.886. The gamma function appears in probability distributions, in physics and in the volume of a ball in n dimensions.

::: math
\[ I_n = \int_0^\infty x^n e^{-x}\,dx = \Big[-x^n e^{-x}\Big]_0^\infty + n\int_0^\infty x^{n-1}e^{-x}\,dx = n\,I_{n-1}, \qquad I_n = n!, \qquad \Gamma(s) = \int_0^\infty x^{s-1}e^{-x}\,dx \]
In code: compute Iₙ for n = 0 to 6 from the reduction formula and with `quad`, then evaluate Γ(½) and Γ(3/2) by `quad` and compare with √π and `math.gamma`.
:::

Predict before running: what is ∫₀^∞ x^{1/2}e^{−x} dx, the "factorial of one half"?

```python type
I = 1.0
for n in range(0, 7):
    if n > 0:
        I = n * I
    num = quad(lambda t: t ** n * math.exp(-t), 0, np.inf)[0]
    print(f"n = {n}: reduction formula {I:6.0f}, quad {num:10.6f}, n! = {math.factorial(n)}")
g_half = quad(lambda t: t ** -0.5 * math.exp(-t), 0, np.inf)[0]
g_3half = quad(lambda t: t ** 0.5 * math.exp(-t), 0, np.inf)[0]
print(f"Gamma(1/2): quad {g_half:.8f}, sqrt(pi) {math.sqrt(math.pi):.8f}, math.gamma {math.gamma(0.5):.8f}")
print(f"Gamma(3/2) = (1/2)!: quad {g_3half:.8f}, sqrt(pi)/2 {math.sqrt(math.pi) / 2:.8f}")
```

```output
n = 0: reduction formula      1, quad   1.000000, n! = 1
n = 1: reduction formula      1, quad   1.000000, n! = 1
n = 2: reduction formula      2, quad   2.000000, n! = 2
n = 3: reduction formula      6, quad   6.000000, n! = 6
n = 4: reduction formula     24, quad  24.000000, n! = 24
n = 5: reduction formula    120, quad 120.000000, n! = 120
n = 6: reduction formula    720, quad 720.000000, n! = 720
Gamma(1/2): quad 1.77245385, sqrt(pi) 1.77245385, math.gamma 1.77245385
Gamma(3/2) = (1/2)!: quad 0.88622693, sqrt(pi)/2 0.88622693
```

The reduction formula and the numerical integrals agree: 1, 1, 2, 6, 24, 120, 720, the factorials. Γ(½) comes out as 1.77245385, which is √π, and Γ(3/2) = (½)! is half of that, 0.88622693, consistent with the reduction formula Γ(s + 1) = sΓ(s) at s = ½.

::: challenge Wallis's reduction formula [medium]
For Wₙ = ∫₀^{π/2} sinⁿx dx, integrating by parts with u = sinⁿ⁻¹x and dv = sin x dx gives Wₙ = ((n − 1)/n)·Wₙ₋₂, with W₀ = π/2 and W₁ = 1. Write `wallis(n)` computing Wₙ with this recursion (no numerical integration).
```python starter
def wallis(n):
    return (n - 1) / n * math.pi / 2
```
```python solution
def wallis(n):
    w = math.pi / 2 if n % 2 == 0 else 1.0
    for k in range(2 + n % 2, n + 1, 2):
        w *= (k - 1) / k
    return w
```
```python test
for _n in (0, 1, 2, 3, 4, 7, 10):
    assert abs(wallis(_n) - quad(lambda t: math.sin(t) ** _n, 0, math.pi / 2)[0]) < 1e-12, f"W_{_n} must match the integral."
assert "quad" not in _source, "Use the reduction formula, not numerical integration."
"SUCCESS: You turned integration by parts into a recursion."
```
Hint: Even n starts from W₀ = π/2 and odd n from W₁ = 1. Multiply by (k − 1)/k for k = 2, 4, … or 3, 5, … up to n.
:::

## 3. Integrals that come back: solving by algebra

For ∫eˣ sin x dx, both factors keep their form when differentiated or integrated, so integrating by parts never lowers anything. Doing it twice, though, brings back the original integral with a minus sign: I = eˣ sin x − eˣ cos x − I. That is an equation for I, and solving it gives I = ½eˣ(sin x − cos x). The integral was never computed directly; it was trapped by algebra.

The same trick gives an important formula for damped oscillations, which describe a plucked guitar string, a car's suspension and an electrical circuit. For a > 0, ∫₀^∞ e^{−at} sin(bt) dt = b/(a² + b²) and ∫₀^∞ e^{−at} cos(bt) dt = a/(a² + b²). These are the Laplace transforms of sine and cosine, the starting point of the method engineers use to solve differential equations by algebra.

::: math
\[ I = \int e^x \sin x\,dx = e^x\sin x - \int e^x\cos x\,dx = e^x \sin x - e^x\cos x - I \;\Rightarrow\; I = \tfrac12 e^x(\sin x - \cos x) + C \]
\[ \int_0^\infty e^{-at}\sin(bt)\,dt = \frac{b}{a^2 + b^2}, \qquad \int_0^\infty e^{-at}\cos(bt)\,dt = \frac{a}{a^2 + b^2} \]
In code: check the antiderivative of eˣ sin x by differentiating, then compare the two damped integrals from `quad` with the formulas for a few values of a and b.
:::

Predict before running: as the damping a shrinks towards 0 with b = 1, what happens to ∫₀^∞ e^{−at} sin t dt?

```python type
I_expr = sp.exp(x) * (sp.sin(x) - sp.cos(x)) / 2
print("derivative of (1/2) e^x (sin x - cos x):", sp.simplify(sp.diff(I_expr, x)))
for a, b in ((1.0, 1.0), (0.5, 3.0), (0.1, 1.0), (0.01, 1.0)):
    s = quad(lambda t: math.exp(-a * t) * math.sin(b * t), 0, np.inf, limit=2000)[0]
    c = quad(lambda t: math.exp(-a * t) * math.cos(b * t), 0, np.inf, limit=2000)[0]
    print(f"a = {a}, b = {b}: sine integral {s:.6f} (formula {b / (a * a + b * b):.6f}), cosine integral {c:.6f} (formula {a / (a * a + b * b):.6f})")
```

```output
derivative of (1/2) e^x (sin x - cos x): exp(x)*sin(x)
a = 1.0, b = 1.0: sine integral 0.500000 (formula 0.500000), cosine integral 0.500000 (formula 0.500000)
a = 0.5, b = 3.0: sine integral 0.324324 (formula 0.324324), cosine integral 0.054054 (formula 0.054054)
a = 0.1, b = 1.0: sine integral 0.990099 (formula 0.990099), cosine integral 0.099010 (formula 0.099010)
a = 0.01, b = 1.0: sine integral 0.999900 (formula 0.999900), cosine integral 0.009999 (formula 0.009999)
```

The antiderivative differentiates back to eˣ sin x. The damped integrals match the formulas to six digits in every case. As a shrinks, the sine integral tends to 1 and the cosine integral to 0, the values the formulas give at a = 0, even though without damping neither integral converges: ∫sin t dt over [0, ∞) just keeps oscillating. For the smallest damping `quad` has to follow hundreds of slow oscillations before the decay makes them negligible, which is why the code raises its subdivision `limit`; the formula needs no such care.

## 4. Boundary terms and average lifetimes

In a definite integral the rule reads ∫ₐᵇ u dv = [uv]ₐᵇ − ∫ₐᵇ v du, and the **boundary term** [uv] often vanishes, as it did for the factorial. It gives a useful fact in probability. If T is a lifetime with density f(t) on [0, ∞), its **survival function** S(t) = P(T > t) = ∫ₜ^∞ f satisfies S′ = −f. The average lifetime is E[T] = ∫₀^∞ t f(t) dt. Integrating by parts with u = t and dv = f dt = −dS gives [−tS(t)]₀^∞ + ∫₀^∞ S(t) dt, and the boundary term is zero when S decays fast enough.

So the average lifetime is the area under the survival curve. This is handy in practice: reliability engineers and medical statisticians often measure S(t) directly, as the fraction of bulbs, machines or patients still going after each time, and never see the density. For an exponential lifetime with S(t) = e^{−t/θ} the area is θ, the mean. For a heavier-tailed lifetime the boundary term needs checking: if S(t) decays only like 1/t, the area is infinite and so is the average.

::: math
\[ \int_a^b u\,dv = \Big[uv\Big]_a^b - \int_a^b v\,du, \qquad E[T] = \int_0^\infty t f(t)\,dt = \Big[-t S(t)\Big]_0^\infty + \int_0^\infty S(t)\,dt = \int_0^\infty S(t)\,dt \]
In code: for an exponential lifetime with mean 1000 hours and for the lifetime with S(t) = (1 + t/500)⁻³, compute the mean both as ∫t f dt and as ∫S dt.
:::

Predict before running: for S(t) = (1 + t/500)⁻³, is the average lifetime more or less than 500 hours?

```python type
lifetimes = {
    "exponential, theta = 1000 h": (lambda t: math.exp(-t / 1000), lambda t: math.exp(-t / 1000) / 1000),
    "S = (1 + t/500)^-3": (lambda t: (1 + t / 500) ** -3, lambda t: 3 / 500 * (1 + t / 500) ** -4),
}
for name, (S, dens) in lifetimes.items():
    mean_density = quad(lambda t: t * dens(t), 0, np.inf)[0]
    mean_survival = quad(S, 0, np.inf)[0]
    print(f"{name:28s}: integral of t f(t) = {mean_density:.4f} h, area under S = {mean_survival:.4f} h")
ts = np.linspace(0, 4000, 400)
for name, (S, _) in lifetimes.items():
    plt.plot(ts, [S(t) for t in ts], label=name)
plt.xlabel("hours"); plt.ylabel("fraction still working S(t)"); plt.legend(); plt.show()
```

```output
exponential, theta = 1000 h : integral of t f(t) = 1000.0000 h, area under S = 1000.0000 h
S = (1 + t/500)^-3          : integral of t f(t) = 250.0000 h, area under S = 250.0000 h
```

For the exponential lifetime both methods give 1000 hours. For S(t) = (1 + t/500)⁻³ both give 250 hours: less than 500, because the survival curve drops steeply at first, even though its long tail keeps a few units going far longer than any exponential would. The plot shows the two survival curves; their areas are the average lifetimes.

::: challenge Average lifetime from survival data [medium]
Write `mean_lifetime(S, n=4000)` returning ∫₀^∞ S(t) dt for a survival function S that accepts NumPy arrays, using the substitution t = tan θ from the last lesson and a midpoint sum with n strips on [0, π/2].
```python starter
def mean_lifetime(S, n=4000):
    h = (math.pi / 2) / n
    th = (np.arange(n) + 0.5) * h
    t = np.tan(th)
    return np.sum(t * S(t) / np.cos(th) ** 2) * h
```
```python solution
def mean_lifetime(S, n=4000):
    h = (math.pi / 2) / n
    th = (np.arange(n) + 0.5) * h
    return np.sum(S(np.tan(th)) / np.cos(th) ** 2) * h
```
```python test
assert abs(mean_lifetime(lambda t: np.exp(-t / 2)) - 2.0) < 1e-6, "Exponential with mean 2: the area under S is 2."
assert abs(mean_lifetime(lambda t: (1 + t) ** -3.0) - 0.5) < 1e-6, "S = (1 + t)^-3: area 1/2."
assert abs(mean_lifetime(lambda t: np.exp(-t * t)) - math.sqrt(math.pi) / 2) < 1e-6, "S = exp(-t^2): area sqrt(pi)/2."
"SUCCESS: You computed an average lifetime as the area under the survival curve."
```
Hint: After integrating by parts, the factor t is gone: the mean is the integral of S itself. Keep the sec²θ = 1/cos²θ from the substitution.
:::

## 5. Why smooth signals have small high harmonics

A function on [0, π] can be written as a sum of sines, f(x) = Σ bₙ sin(nx), with **Fourier coefficients** bₙ = (2/π)∫₀^π f(x) sin(nx) dx. How fast bₙ shrinks decides how many terms are needed, which is the heart of audio and image compression. Integrating by parts answers it. Taking u = f and dv = sin(nx) dx gives a boundary term with a factor 1/n, plus (1/n)∫f′ cos(nx) dx. If the boundary term does not vanish, bₙ shrinks like 1/n. If it does, integrate by parts again, gaining another 1/n each time, for as long as the derivatives are smooth and their boundary terms vanish.

So smoothness is speed. A function that jumps (a square wave, or one that does not vanish at the ends, such as f(x) = x) has coefficients falling like 1/n: many harmonics are needed, and truncating the series produces ringing at the jumps. A function with only a kink (a triangle) has coefficients falling like 1/n². A smooth function such as x(π − x), with both ends zero, falls like 1/n³. This is why sharp edges in a photo cost the most to compress.

::: math
\[ b_n = \frac2\pi\int_0^\pi f(x)\sin(nx)\,dx = \frac2\pi\Big[-\frac{f(x)\cos(nx)}{n}\Big]_0^\pi + \frac{2}{\pi n}\int_0^\pi f'(x)\cos(nx)\,dx \]
- A jump or non-zero end gives bₙ ∝ 1/n; a kink 1/n²; one more degree of smoothness, one more power of n.
In code: compute bₙ for f(x) = x, a triangle with its peak at π/2, and x(π − x), for odd n up to 81, and estimate the decay power from the slope of log|bₙ| against log n.
:::

Predict before running: for the triangle wave, if n triples from 27 to 81, by what factor does |bₙ| shrink?

```python type
shapes = {
    "f(x) = x (ends do not vanish)": lambda t: t,
    "triangle, peak at pi/2 (kink)": lambda t: min(t, math.pi - t),
    "x (pi - x) (smooth)": lambda t: t * (math.pi - t),
}
ns = np.array([1, 3, 9, 27, 81])
for name, fn in shapes.items():
    b = np.array([2 / math.pi * quad(lambda t: fn(t) * math.sin(n * t), 0, math.pi, limit=400, points=[math.pi / 2])[0] for n in ns])
    slope = np.polyfit(np.log(ns), np.log(np.abs(b)), 1)[0]
    print(f"{name:32s}: |b_n| = " + ", ".join(f"{abs(v):.2e}" for v in b) + f"; decay power {-slope:.2f}")
```

```output
f(x) = x (ends do not vanish)   : |b_n| = 2.00e+00, 6.67e-01, 2.22e-01, 7.41e-02, 2.47e-02; decay power 1.00
triangle, peak at pi/2 (kink)   : |b_n| = 1.27e+00, 1.41e-01, 1.57e-02, 1.75e-03, 1.94e-04; decay power 2.00
x (pi - x) (smooth)             : |b_n| = 2.55e+00, 9.43e-02, 3.49e-03, 1.29e-04, 4.79e-06; decay power 3.00
```

The coefficients of f(x) = x fall in proportion to 1/n, those of the triangle like 1/n², and those of the smooth x(π − x) like 1/n³: the fitted powers come out at 1, 2 and 3. For the triangle, tripling n divides |bₙ| by about 9. Each extra degree of smoothness at the ends and inside buys one more power of n, exactly as repeated integration by parts predicts.

## Reference: integration by parts

- ∫u dv = uv − ∫v du; choose u to simplify when differentiated (LIATE: logs, inverse trig, algebraic, trig, exponential).
- Definite: ∫ₐᵇ u dv = [uv]ₐᵇ − ∫ₐᵇ v du; check whether the boundary term vanishes.
- Reduction formulas: ∫₀^∞ xⁿe^{−x} dx = n Iₙ₋₁ = n!; Γ(s) extends the factorial, Γ(½) = √π; Wallis: Wₙ = ((n − 1)/n)Wₙ₋₂.
- Cyclic integrals: integrate by parts twice and solve for I; ∫₀^∞ e^{−at} sin bt dt = b/(a² + b²).
- E[T] = ∫₀^∞ S(t) dt, the area under the survival curve.
- Fourier coefficients: each degree of smoothness gives one more power of 1/n.

As a transfer task, the charge on a capacitor in a circuit driven by a decaying voltage involves ∫₀^T t²e^{−t/τ} dt. Find a formula with two integrations by parts, check it with SymPy and `quad` for τ = 0.5 s and T = 2 s, and find the limit as T → ∞, comparing it with Γ(3)τ³. The next lesson splits rational functions into simple pieces to integrate them: partial fractions.
