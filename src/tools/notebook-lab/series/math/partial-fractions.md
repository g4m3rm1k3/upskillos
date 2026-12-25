# Partial fractions

A population of fish grows quickly at first and then levels off as the lake fills up. How long does it take to grow from 10 fish to 900? An electrical circuit or a control system's response is often a fraction of polynomials; turning it into a signal over time means splitting that fraction into simple pieces. A sum like 1/(1·2) + 1/(2·3) + 1/(3·4) + … looks hopeless until each term splits in two and almost everything cancels. All three are solved by **partial fractions**: writing a ratio of polynomials as a sum of simpler fractions whose denominators are the factors of the original.

[Substitution](#/notebook-lab?lesson=math-substitution) and [integration by parts](#/notebook-lab?lesson=math-integration-by-parts) gave general techniques. This one is specific to **rational functions**, p(x)/q(x) with polynomials p and q, and it always works once q is factored. The lesson covers the cover-up method for distinct linear factors, repeated and quadratic factors, polynomial division when the top has too high a degree, the logistic growth model, and telescoping sums.

Prerequisites: [integration by substitution](#/notebook-lab?lesson=math-substitution) and [derivatives of exponential, logarithmic and trigonometric functions](#/notebook-lab?lesson=math-exponential-log-and-trig-derivatives). Run the demos in order: the first one imports the libraries the rest use.

## 1. Distinct linear factors and the cover-up method

The fraction 1/(x² − 1) has no obvious antiderivative, but its denominator factors as (x − 1)(x + 1), and the fraction splits: 1/((x − 1)(x + 1)) = A/(x − 1) + B/(x + 1). Each piece integrates to a logarithm. To find A, multiply both sides by (x − 1) and set x = 1: the B term vanishes and A = 1/(1 + 1) = ½. Likewise B = 1/(−1 − 1) = −½. This shortcut, multiplying by one factor and evaluating at its root, is the **cover-up method**: "cover up" the factor (x − 1) in the original and evaluate what remains at x = 1.

In general, for distinct roots r₁, …, r_k and a numerator of lower degree than the denominator, p(x)/∏(x − rᵢ) = Σ Aᵢ/(x − rᵢ) with Aᵢ = p(rᵢ)/∏_{j≠i}(rᵢ − r_j). The integral is then Σ Aᵢ ln|x − rᵢ|. SymPy's `apart` does the splitting automatically, and checking by recombining the fractions is easy.

::: math
\[ \frac{1}{x^2 - 1} = \frac{1/2}{x - 1} - \frac{1/2}{x + 1}, \qquad A_i = \frac{p(r_i)}{\prod_{j\ne i}(r_i - r_j)}, \qquad \int \frac{dx}{x^2 - 1} = \frac12\ln\Big|\frac{x - 1}{x + 1}\Big| + C \]
In code: split 1/(x² − 1) and (3x + 5)/((x − 1)(x + 2)(x − 3)) by the cover-up formula and with `sp.apart`, recombine to check, and compare a definite integral from the logarithms with `quad`.
:::

Predict before running: in (3x + 5)/((x − 1)(x + 2)(x − 3)), what is the coefficient of 1/(x − 3)?

```python type
import math
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
from scipy.integrate import quad, solve_ivp

x = sp.symbols("x")
def cover_up_coeffs(p, roots):
    return [p.subs(x, r) / sp.prod([r - s for s in roots if s != r]) for r in roots]
for p, roots in ((sp.Integer(1), [1, -1]), (3 * x + 5, [1, -2, 3])):
    q = sp.prod([x - r for r in roots])
    coeffs = cover_up_coeffs(p, roots)
    pieces = sum(A / (x - r) for A, r in zip(coeffs, roots))
    print(f"({p})/({sp.factor(q)}): cover-up {coeffs}, apart: {sp.apart(p / q, x)}, recombines: {sp.simplify(pieces - p / q) == 0}")
F = lambda t: 0.5 * math.log(abs((t - 1) / (t + 1)))
print(f"integral of 1/(x^2 - 1) on [2, 5]: logs {F(5) - F(2):.10f}, quad {quad(lambda t: 1 / (t * t - 1), 2, 5)[0]:.10f}")
```

```output
(1)/((x - 1)*(x + 1)): cover-up [1/2, -1/2], apart: -1/(2*(x + 1)) + 1/(2*(x - 1)), recombines: True
(3*x + 5)/((x - 3)*(x - 1)*(x + 2)): cover-up [-4/3, -1/15, 7/5], apart: -1/(15*(x + 2)) - 4/(3*(x - 1)) + 7/(5*(x - 3)), recombines: True
integral of 1/(x^2 - 1) on [2, 5]: logs 0.3465735903, quad 0.3465735903
```

The cover-up coefficients are ½ and −½ for the first fraction, and for the second, −4/3, −1/15 and 7/5. The coefficient of 1/(x − 3) is the numerator 3·3 + 5 = 14 divided by (3 − 1)(3 + 2) = 10, that is 7/5. `apart` agrees, and recombining the pieces gives back the original exactly. The definite integral from the logarithms, ½ln(2) ≈ 0.3466, matches `quad` to ten digits.

::: challenge The cover-up method [easy]
Write `cover_up(p, roots)` that returns the list of coefficients Aᵢ in p(x)/∏(x − rᵢ) = Σ Aᵢ/(x − rᵢ), for a Python function p and a list of distinct numbers `roots`. Assume p has lower degree than the denominator.
```python starter
def cover_up(p, roots):
    return [p(r) for r in roots]
```
```python solution
def cover_up(p, roots):
    out = []
    for i, r in enumerate(roots):
        denom = 1.0
        for j, s in enumerate(roots):
            if j != i:
                denom *= r - s
        out.append(p(r) / denom)
    return out
```
```python test
assert np.allclose(cover_up(lambda t: 1.0, [1, -1]), [0.5, -0.5]), "1/(x^2 - 1) = (1/2)/(x - 1) - (1/2)/(x + 1)."
assert np.allclose(cover_up(lambda t: 3 * t + 5, [1, -2, 3]), [-4 / 3, -1 / 15, 7 / 5]), "Evaluate the rest of the denominator at each root."
_A = cover_up(lambda t: t * t + 1, [0, 1, 2, 3])
_xv = 0.37
assert abs(sum(a / (_xv - r) for a, r in zip(_A, [0, 1, 2, 3])) - (_xv ** 2 + 1) / (_xv * (_xv - 1) * (_xv - 2) * (_xv - 3))) < 1e-12, "The pieces must add back to the original."
"SUCCESS: You split a fraction with the cover-up method."
```
Hint: Multiplying by (x − rᵢ) and setting x = rᵢ leaves p(rᵢ) divided by the product of (rᵢ − r_j) over all the other roots.
:::

## 2. Repeated and quadratic factors

A repeated factor needs one term for each power. For 1/(x(x + 1)²) the form is A/x + B/(x + 1) + C/(x + 1)². Cover-up still gives A (at x = 0) and C (multiply by (x + 1)² and set x = −1), and B follows from comparing one more value of x or the behaviour at infinity. The (x + 1)⁻² piece integrates to −1/(x + 1), not a logarithm.

A quadratic factor with no real roots, such as x² + 1, gets a numerator of the form Bx + C. Its integral splits into a logarithm and an arctangent: ∫(Bx + C)/(x² + 1) dx = (B/2)ln(x² + 1) + C arctan x. Every polynomial with real coefficients factors into linear and such irreducible quadratic factors, so these are the only kinds of piece that ever appear. This is why the antiderivative of any rational function is built from rational functions, logarithms and arctangents.

::: math
\[ \frac{1}{x(x+1)^2} = \frac1x - \frac{1}{x+1} - \frac{1}{(x+1)^2}, \qquad \frac{2x^2 + x + 1}{(x - 1)(x^2 + 1)} = \frac{2}{x - 1} + \frac{1}{x^2 + 1} \]
In code: split both fractions with `apart`, integrate them with SymPy, check by differentiating, and compare a definite integral with `quad`.
:::

Predict before running: which function will appear in the antiderivative of the second fraction because of the factor x² + 1?

```python type
for expr in (1 / (x * (x + 1) ** 2), (2 * x ** 2 + x + 1) / ((x - 1) * (x ** 2 + 1))):
    parts = sp.apart(expr, x)
    F = sp.integrate(parts, x)
    print(f"{expr}  =  {parts}")
    print(f"   antiderivative: {F};  derivative check: {sp.simplify(sp.diff(F, x) - expr)}")
expr = (2 * x ** 2 + x + 1) / ((x - 1) * (x ** 2 + 1))
F = sp.integrate(sp.apart(expr, x), x)
print(f"integral on [2, 4]: SymPy {float(F.subs(x, 4) - F.subs(x, 2)):.10f}, quad {quad(sp.lambdify(x, expr), 2, 4)[0]:.10f}")
```

```output
1/(x*(x + 1)**2)  =  -1/(x + 1) - 1/(x + 1)**2 + 1/x
   antiderivative: log(x) - log(x + 1) + 1/(x + 1);  derivative check: 0
(2*x**2 + x + 1)/((x - 1)*(x**2 + 1))  =  1/(x**2 + 1) + 2/(x - 1)
   antiderivative: 2*log(x - 1) + atan(x);  derivative check: 0
integral on [2, 4]: SymPy 2.4158935232, quad 2.4158935232
```

The first fraction splits into 1/x − 1/(x + 1) − 1/(x + 1)², and its antiderivative mixes logarithms with the rational term 1/(x + 1). The second splits into 2/(x − 1) + 1/(x² + 1), whose antiderivative is 2 ln(x − 1) + arctan x: the irreducible quadratic contributes the arctangent. Both check by differentiation, and the definite integral matches `quad`.

## 3. When the top is too big: divide first

Partial fractions need the numerator's degree to be less than the denominator's. Otherwise, divide first, exactly as 17/5 = 3 + 2/5: polynomial long division writes p/q = s + r/q, with a polynomial quotient s and a remainder r of lower degree than q. The quotient integrates term by term, and the remainder fraction splits as before.

Division also reveals how the function behaves far away. For (x³ + 2x)/(x² − 1), division gives x + 3x/(x² − 1), so for large x the graph approaches the straight line y = x, a slant asymptote. NumPy's `polydiv` divides coefficient arrays, and SymPy's `div` does it symbolically.

::: math
\[ \frac{p(x)}{q(x)} = s(x) + \frac{r(x)}{q(x)}, \ \deg r < \deg q, \qquad \frac{x^3 + 2x}{x^2 - 1} = x + \frac{3x}{x^2 - 1} = x + \frac{3/2}{x - 1} + \frac{3/2}{x + 1} \]
In code: divide x³ + 2x by x² − 1 with `np.polydiv` and `sp.div`, split the remainder, and compare the function with its asymptote y = x at large x.
:::

Predict before running: at x = 100, how far is (x³ + 2x)/(x² − 1) above the line y = x?

```python type
quot, rem = np.polydiv([1, 0, 2, 0], [1, 0, -1])
print("np.polydiv: quotient", quot, "remainder", rem)
s, r = sp.div(x ** 3 + 2 * x, x ** 2 - 1, x)
print(f"sp.div: quotient {s}, remainder {r}; remainder split: {sp.apart(r / (x ** 2 - 1), x)}")
g = lambda t: (t ** 3 + 2 * t) / (t * t - 1)
for t in (10, 100, 1000):
    print(f"x = {t}: f(x) - x = {g(t) - t:.6f}, 3/x = {3 / t:.6f}")
```

```output
np.polydiv: quotient [1. 0.] remainder [3. 0.]
sp.div: quotient x, remainder 3*x; remainder split: 3/(2*(x + 1)) + 3/(2*(x - 1))
x = 10: f(x) - x = 0.303030, 3/x = 0.300000
x = 100: f(x) - x = 0.030003, 3/x = 0.030000
x = 1000: f(x) - x = 0.003000, 3/x = 0.003000
```

Division gives the quotient x and remainder 3x, and the remainder splits as (3/2)/(x − 1) + (3/2)/(x + 1). At x = 100 the function is 0.030003 above the line y = x, close to 3/x = 0.03, because 3x/(x² − 1) ≈ 3/x for large x. The gap shrinks to zero: y = x is the slant asymptote.

## 4. The logistic model: how long to grow?

A population P with growth rate r and carrying capacity K often follows the **logistic equation** dP/dt = rP(1 − P/K): almost exponential growth while P is small, slowing to zero as P approaches K. Separating the variables, dt = K dP/(rP(K − P)), so the time to grow from P₀ to P₁ is an integral of a rational function. Partial fractions split K/(P(K − P)) into 1/P + 1/(K − P), whose integrals are logarithms.

The result is t = (1/r) ln[P₁(K − P₀)/(P₀(K − P₁))]. Compared with pure exponential growth, which would take (1/r) ln(P₁/P₀), the logistic model takes longer, and much longer as P₁ approaches K, because growth slows down. The same equation models the spread of a rumour or an epidemic early on, the adoption of a new product, and an autocatalytic chemical reaction.

::: math
\[ \frac{dP}{dt} = rP\Big(1 - \frac PK\Big), \qquad \frac{K}{P(K - P)} = \frac1P + \frac{1}{K - P}, \qquad t = \frac1r \ln\frac{P_1(K - P_0)}{P_0(K - P_1)} \]
In code: for r = 0.5 per month and K = 1000, compute the time from 10 to 900 fish with the formula, with `quad` on the integral, by simulating the equation with `solve_ivp` until P = 900, and with the exponential formula.
:::

Predict before running: does the population take longer or shorter to reach 900 than pure exponential growth would?

```python type
r, K, P0, P1 = 0.5, 1000.0, 10.0, 900.0
t_formula = math.log(P1 * (K - P0) / (P0 * (K - P1))) / r
t_quad = quad(lambda P: K / (r * P * (K - P)), P0, P1)[0]
hit = lambda t, P: P[0] - P1
hit.terminal = True
sol = solve_ivp(lambda t, P: r * P * (1 - P / K), (0, 100), [P0], events=hit, rtol=1e-10, atol=1e-10)
print(f"time from {P0:.0f} to {P1:.0f}: formula {t_formula:.6f}, quad {t_quad:.6f}, simulation {sol.t_events[0][0]:.6f} months")
print(f"pure exponential growth would take {math.log(P1 / P0) / r:.6f} months")
for target in (500, 990, 999):
    print(f"  to reach {target}: {math.log(target * (K - P0) / (P0 * (K - target))) / r:.3f} months")
```

```output
time from 10 to 900: formula 13.584689, quad 13.584689, simulation 13.584689 months
pure exponential growth would take 8.999619 months
  to reach 500: 9.190 months
  to reach 990: 18.380 months
  to reach 999: 23.004 months
```

The formula, the integral and the simulation agree: about 13.58 months. Pure exponential growth would reach 900 in about 9.0 months, so the slowing near capacity adds over four months. Reaching 500, halfway, takes about 9.2 months; 990 takes about 18.4 and 999 about 23.0: each step closer to K takes longer, and K itself is never reached.

::: challenge Logistic growth time [medium]
Write `logistic_time(P0, P1, K, r)` returning the time for a logistic population to grow from P0 to P1 (with 0 < P0 < P1 < K), using the formula from partial fractions.
```python starter
def logistic_time(P0, P1, K, r):
    return math.log(P1 / P0) / r
```
```python solution
def logistic_time(P0, P1, K, r):
    return math.log(P1 * (K - P0) / (P0 * (K - P1))) / r
```
```python test
assert abs(logistic_time(10, 900, 1000, 0.5) - quad(lambda P: 1000 / (0.5 * P * (1000 - P)), 10, 900)[0]) < 1e-8, "Matches the integral of K/(rP(K - P))."
assert abs(logistic_time(1, 50, 100, 1.0) - math.log(99)) < 1e-12, "From 1 to the halfway point 50 with K = 100: ln 99."
assert logistic_time(10, 20, 1e9, 0.3) - math.log(2) / 0.3 < 1e-6, "With a huge K the model is exponential: doubling time ln 2 / r."
"SUCCESS: You derived a growth time with partial fractions."
```
Hint: Integrate 1/P + 1/(K − P) from P₀ to P₁: ln P − ln(K − P). Combine the logarithms and divide by r.
:::

## 5. Telescoping sums

Partial fractions work on sums as well as integrals. The term 1/(k(k + 1)) splits into 1/k − 1/(k + 1), so in the sum from k = 1 to n each negative piece cancels the next term's positive piece: (1 − ½) + (½ − ⅓) + … + (1/n − 1/(n + 1)) = 1 − 1/(n + 1). Like a collapsing telescope, only the ends survive, and the infinite sum is exactly 1.

When the factors are further apart, more terms survive at the ends. For 1/(k(k + 2)) = ½(1/k − 1/(k + 2)), the pieces cancel two steps apart, leaving ½(1 + ½ − 1/(n + 1) − 1/(n + 2)), which tends to ¾. Telescoping gives exact values for sums that would otherwise need many terms, and it appears in algorithm analysis, probability (expected waiting times) and physics.

::: math
\[ \sum_{k=1}^{n} \frac{1}{k(k+1)} = \sum_{k=1}^{n} \Big(\frac1k - \frac{1}{k+1}\Big) = 1 - \frac{1}{n+1}, \qquad \sum_{k=1}^{n} \frac{1}{k(k+2)} = \frac12\Big(\frac32 - \frac{1}{n+1} - \frac{1}{n+2}\Big) \]
In code: compare the direct sums with the telescoped formulas for several n, using exact fractions, and print the limits.
:::

Predict before running: what is the sum of 1/(k(k + 2)) for k from 1 to infinity?

```python type
from fractions import Fraction as Fr
for n in (1, 5, 50, 1000):
    s1 = sum(Fr(1, k * (k + 1)) for k in range(1, n + 1))
    s2 = sum(Fr(1, k * (k + 2)) for k in range(1, n + 1))
    t1 = 1 - Fr(1, n + 1)
    t2 = Fr(1, 2) * (Fr(3, 2) - Fr(1, n + 1) - Fr(1, n + 2))
    print(f"n = {n:4d}: 1/(k(k+1)) sum {float(s1):.8f}, formula equal: {s1 == t1};  1/(k(k+2)) sum {float(s2):.8f}, formula equal: {s2 == t2}")
k, n = sp.symbols("k n", positive=True, integer=True)
print("SymPy limits:", sp.summation(1 / (k * (k + 1)), (k, 1, sp.oo)), "and", sp.summation(1 / (k * (k + 2)), (k, 1, sp.oo)))
```

```output
n =    1: 1/(k(k+1)) sum 0.50000000, formula equal: True;  1/(k(k+2)) sum 0.33333333, formula equal: True
n =    5: 1/(k(k+1)) sum 0.83333333, formula equal: True;  1/(k(k+2)) sum 0.59523810, formula equal: True
n =   50: 1/(k(k+1)) sum 0.98039216, formula equal: True;  1/(k(k+2)) sum 0.73058069, formula equal: True
n = 1000: 1/(k(k+1)) sum 0.99900100, formula equal: True;  1/(k(k+2)) sum 0.74900150, formula equal: True
SymPy limits: 1 and 3/4
```

The exact fractions confirm both formulas for every n. The first sum creeps up to 1 and the second to ¾, as SymPy's infinite sums confirm. Splitting each term into two pieces turned a sum with n terms into a formula with two or four.

::: challenge A telescoping sum [medium]
Write `telescope(n)` returning Σ_{k=1}^{n} 1/(k(k + 2)) as a float, using the telescoped formula, with no loop and no `sum`.
```python starter
def telescope(n):
    return 1 - 1 / (n + 1)
```
```python solution
def telescope(n):
    return 0.5 * (1.5 - 1 / (n + 1) - 1 / (n + 2))
```
```python test
for _n in (1, 2, 10, 1000):
    _direct = sum(1 / (_k * (_k + 2)) for _k in range(1, _n + 1))
    assert abs(telescope(_n) - _direct) < 1e-12, f"n = {_n}: must match the direct sum."
assert abs(telescope(10 ** 9) - 0.75) < 1e-8, "The infinite sum is 3/4."
assert "for " not in _source and "sum(" not in _source, "Use the formula, not a loop."
"SUCCESS: You summed a series by telescoping."
```
Hint: 1/(k(k + 2)) = ½(1/k − 1/(k + 2)). Write out the first few and last few terms: 1 and ½ survive at the start, and 1/(n + 1) and 1/(n + 2) at the end.
:::

## Reference: partial fractions

- For deg p < deg q with q factored: distinct linear factors give Σ Aᵢ/(x − rᵢ), with Aᵢ = p(rᵢ)/∏_{j≠i}(rᵢ − r_j) (cover-up).
- Repeated factor (x − r)ᵐ: terms A₁/(x − r) + … + A_m/(x − r)ᵐ. Irreducible quadratic: (Bx + C)/(x² + bx + c).
- Integrals: ln|x − r|, −1/((m − 1)(x − r)^{m−1}), ln and arctan for quadratics.
- If deg p ≥ deg q, divide first: p/q = s + r/q; s gives the asymptote.
- Logistic: t = (1/r) ln[P₁(K − P₀)/(P₀(K − P₁))].
- Telescoping: 1/(k(k + 1)) = 1/k − 1/(k + 1); only the end terms survive.

As a transfer task, in a chemical reaction A + B → C with initial concentrations a = 2 and b = 1 mol/L, the product concentration x obeys dx/dt = k(a − x)(b − x) with k = 0.3 L/(mol·s). Separate the variables, use partial fractions to find the time to reach x = 0.9 mol/L, check it with `solve_ivp`, and explain why x can never reach 1. The next lesson computes integrals numerically with weighted sums of samples: numerical integration with the trapezoid and Simpson rules.
