# Rounding error and cancellation

Every arithmetic operation on floating-point numbers is rounded to the nearest representable number, with a relative error of at most about 1.1 × 10⁻¹⁶ in double precision, the **unit roundoff** u. One rounding is harmless. The trouble comes from two mechanisms that amplify it. **Cancellation**: subtracting two nearly equal numbers wipes out their leading digits, and the result has few correct digits left, because the earlier rounding errors in the inputs are now large relative to the small difference. **Accumulation**: adding millions of numbers one at a time commits millions of roundings, and when the running total is much larger than the terms, each term loses digits as it is added.

Neither is a bug in the computer. Both are properties of a formula, and the cure is almost always to rewrite the formula so that it computes the same mathematical quantity without the dangerous step. This lesson builds on [how computers store numbers](#/notebook-lab?lesson=math-floating-point), which explained why rounding happens, and shows how to spot and remove these errors in five everyday calculations: a limit, the quadratic formula, a long sum, the variance of a data set, and compound interest.

Prerequisites: [how computers store numbers](#/notebook-lab?lesson=math-floating-point), [Taylor series](#/notebook-lab?lesson=math-taylor-series) and [summary statistics](#/notebook-lab?lesson=math-descriptive-statistics). Run the demos in order: the first one imports the libraries the rest use.

## 1. Catastrophic cancellation

The expression (1 − cos x)/x² tends to ½ as x → 0, but evaluated directly for small x it goes badly wrong. For x = 10⁻⁵, cos x = 0.99999999995: the subtraction 1 − cos x keeps only the digits after the long run of nines, and cos x was stored with an error of about 10⁻¹⁶, which is now a relative error of about 10⁻⁶ in the difference of 5 × 10⁻¹¹. For x = 10⁻⁸, cos x rounds to exactly 1 and the answer is 0.

The cure is an identity: 1 − cos x = 2 sin²(x/2), which involves no subtraction of nearly equal numbers. The general lesson is that the relative error of a − b is about u(|a| + |b|)/|a − b|: large when the inputs are large compared with their difference.

::: math
\[ \frac{1 - \cos x}{x^2} = \frac{2\sin^2(x/2)}{x^2} = \frac12 - \frac{x^2}{24} + \cdots; \qquad \text{relative error of } a - b \approx u\,\frac{|a| + |b|}{|a - b|} \]
In code: for x = 10⁻¹ to 10⁻⁹, compute the direct formula and the rewritten one, and their relative errors against the Taylor series ½ − x²/24 + x⁴/720 − … summed to eight terms; also report the predicted error u · 2/(1 − cos x).
:::

Predict before running: at x = 10⁻⁴, about how many correct digits does the direct formula give?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

u = 2.0 ** -53
rows = []
for k in range(1, 10):
    x = 10.0 ** -k
    direct = (1 - math.cos(x)) / x ** 2
    stable = 2 * math.sin(x / 2) ** 2 / x ** 2
    exact = sum((-1) ** j * x ** (2 * j) / math.factorial(2 * j + 2) for j in range(8))
    rows.append({"x": f"1e-{k}", "direct": f"{direct:.15f}", "rewritten": f"{stable:.15f}",
                 "direct rel. error": f"{abs(direct - exact) / exact:.1e}", "rewritten rel. error": f"{abs(stable - exact) / exact:.1e}",
                 "predicted": f"{u * 2 / (x * x / 2):.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
   x            direct         rewritten direct rel. error rewritten rel. error predicted
1e-1 0.499583472197418 0.499583472197423           1.1e-14              1.1e-16   4.4e-14
1e-2 0.499995833347366 0.499995833347222           2.9e-13              1.1e-16   4.4e-12
1e-3 0.499999958325503 0.499999958333335           1.6e-11              0.0e+00   4.4e-10
1e-4 0.499999996961265 0.499999999583333           5.2e-09              1.1e-16   4.4e-08
1e-5 0.500000041370185 0.499999999995833           8.3e-08              1.1e-16   4.4e-06
1e-6 0.500044450291171 0.499999999999958           8.9e-05              0.0e+00   4.4e-04
1e-7 0.499600361081320 0.500000000000000           8.0e-04              1.1e-16   4.4e-02
1e-8 0.000000000000000 0.500000000000000           1.0e+00              0.0e+00   4.4e+00
1e-9 0.000000000000000 0.500000000000000           1.0e+00              0.0e+00   4.4e+02
```

The direct formula loses accuracy steadily as x shrinks: about 5 × 10⁻⁹ relative error at x = 10⁻⁴, so roughly half of the sixteen digits are gone; at x = 10⁻⁷ it is wrong in the fourth digit, and by x = 10⁻⁸ it returns 0 because cos x rounds to 1. The prediction u · 2/(1 − cos x) is a bound that grows at the same rate as the actual error, which is usually several times smaller because rounding errors are not all as bad as the worst case. The rewritten formula is accurate to the last digit for every x: it computes the same mathematical function, but it never subtracts nearly equal numbers. Recognising a subtraction of nearly equal quantities is the main skill in avoiding cancellation, and a trigonometric, algebraic or series identity is the usual fix.

## 2. The quadratic formula

The roots of ax² + bx + c = 0 are (−b ± √(b² − 4ac))/(2a). When b² is much larger than 4ac, √(b² − 4ac) is very close to |b|, and one of the two signs subtracts nearly equal numbers. For x² − 10⁸x + 1 = 0, the roots are about 10⁸ and 10⁻⁸, and the textbook formula computes the small one with a large relative error.

The stable method computes the large root with the sign that adds magnitudes, q = −½(b + sign(b)√(b² − 4ac)), so x₁ = q/a, and then the small root from the product of the roots, x₂ = c/q (Vieta's formula), which involves no subtraction.

::: math
\[ q = -\tfrac12\Big(b + \operatorname{sign}(b)\sqrt{b^2 - 4ac}\Big), \qquad x_1 = \frac{q}{a}, \qquad x_2 = \frac{c}{q} \qquad (x_1x_2 = c/a) \]
In code: the roots of x² − bx + 1 for b = 10², 10⁴, 10⁶, 10⁸ by the textbook formula and the stable method; compare the small root with the accurate value from the series 1/b + 1/b³ + 2/b⁵, and check the product of the roots.
:::

Predict before running: for b = 10⁸, will the textbook small root be off in the third digit, the eighth digit, or completely wrong?

```python type
def textbook(a, b, c):
    d = math.sqrt(b * b - 4 * a * c)
    return (-b + d) / (2 * a), (-b - d) / (2 * a)
def stable(a, b, c):
    q = -0.5 * (b + math.copysign(math.sqrt(b * b - 4 * a * c), b))
    return q / a, c / q
rows = []
for e in (2, 4, 6, 8):
    b = 10.0 ** e
    t1, t2 = textbook(1.0, -b, 1.0)
    s1, s2 = stable(1.0, -b, 1.0)
    small_true = 1 / b + 1 / b ** 3 + 2 / b ** 5
    t_small = min(t1, t2)
    rows.append({"b": f"1e{e}", "textbook small root": f"{t_small:.10e}", "stable small root": f"{min(s1, s2):.10e}",
                 "textbook rel. error": f"{abs(t_small - small_true) / small_true:.1e}", "stable rel. error": f"{abs(min(s1, s2) - small_true) / small_true:.1e}",
                 "textbook product": f"{t1 * t2:.6f}"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
  b textbook small root stable small root textbook rel. error stable rel. error textbook product
1e2    1.0001000200e-02  1.0001000200e-02             4.9e-12           5.0e-12         1.000000
1e4    1.0000000111e-04  1.0000000100e-04             1.1e-09           0.0e+00         1.000000
1e6    1.0000076145e-06  1.0000000000e-06             7.6e-06           2.1e-16         1.000008
1e8    7.4505805969e-09  1.0000000000e-08             2.5e-01           1.7e-16         0.745058
```

For small b both methods agree. As b grows, the textbook small root loses digits, and at b = 10⁸ it is off by about 25%, so the product of the roots, which should be exactly 1, comes out as about 0.745. The stable method gets every digit right at every b, because it never subtracts two nearly equal numbers: it adds b and the square root, which have the same sign, and obtains the small root by division. Library root-finders use this form; the textbook formula is a correct piece of algebra but a poor algorithm.

::: challenge Stable quadratic roots [medium]
Write `quad_roots(a, b, c)` returning the two real roots of ax² + bx + c = 0 (assume b² > 4ac and b ≠ 0) as a tuple (smaller, larger), computed stably: q = −(b + sign(b)√(b² − 4ac))/2, roots q/a and c/q.
```python starter
def quad_roots(a, b, c):
    d = math.sqrt(b * b - 4 * a * c)
    r1, r2 = (-b + d) / (2 * a), (-b - d) / (2 * a)
    return min(r1, r2), max(r1, r2)
```
```python solution
def quad_roots(a, b, c):
    q = -0.5 * (b + math.copysign(math.sqrt(b * b - 4 * a * c), b))
    r1, r2 = q / a, c / q
    return min(r1, r2), max(r1, r2)
```
```python test
_r = quad_roots(1.0, -3.0, 2.0)
assert abs(_r[0] - 1) < 1e-15 and abs(_r[1] - 2) < 1e-15, "x^2 - 3x + 2 has roots 1 and 2."
_r = quad_roots(1.0, -1e9, 1.0)
assert abs(_r[0] - 1e-9) / 1e-9 < 1e-14 and abs(_r[1] - 1e9) / 1e9 < 1e-14, "The tiny root must be accurate to all digits."
_r = quad_roots(2.0, 1e8, 3.0)
assert abs(_r[1] - (-3e-8)) / 3e-8 < 1e-7 and abs(_r[0] * _r[1] - 1.5) < 1e-12, "Positive b: the small root is negative, product c/a."
"SUCCESS: You solved a quadratic without cancellation."
```
Hint: Compute the root of larger magnitude by adding numbers of the same sign, then divide c by q for the other.
:::

## 3. Adding many numbers

Adding n numbers one at a time can lose accuracy in proportion to n: each addition rounds, and when the running total is large, small terms lose most of their digits as they are added. In single precision (about 7 digits), adding 0.1 a million times one by one gives a visibly wrong answer. Three remedies exist. **Pairwise summation** adds numbers in a balanced tree, so each number takes part in only about log₂ n additions; NumPy's sum does this. **Kahan's compensated summation** keeps a second variable that captures the low-order bits lost at each step and feeds them back in. **Exact summation** (math.fsum) tracks the sum exactly using several floats and rounds once at the end.

Order also matters: adding the terms of the harmonic series 1 + ½ + ⅓ + … from the smallest to the largest is more accurate than from the largest, because small terms are combined with each other before meeting the large total.

::: math
\[ \text{sequential: error} \lesssim (n - 1)\,u\sum|x_i|, \qquad \text{pairwise: } \lesssim u\,\log_2 n\sum|x_i|, \qquad \text{Kahan: } \lesssim 2u\sum|x_i| \]
In code: in single precision, sum 0.1 one million times sequentially (np.cumsum), pairwise (np.sum), with Kahan's method, and exactly; then the first million terms of the harmonic series in single precision, forwards and backwards, against an accurate double-precision value.
:::

Predict before running: summing 0.1 one million times sequentially in single precision, will the error be in the sixth digit, the third digit, or the first digit?

```python type
n = 1_000_000
x32 = np.full(n, 0.1, dtype=np.float32)
seq = np.cumsum(x32)[-1]
pair = np.sum(x32)
def kahan(xs):
    s = xs.dtype.type(0); c = xs.dtype.type(0)
    for v in xs:
        y = v - c
        t = s + y
        c = (t - s) - y
        s = t
    return s
exact = float(np.float32(0.1)) * n
print(f"float32 0.1 is really {float(np.float32(0.1)):.12f}; exact total of a million of them {exact:.4f}")
print(f"sequential {float(seq):.4f} (error {abs(float(seq) - exact):.1f}); pairwise {float(pair):.4f} (error {abs(float(pair) - exact):.3f})")
k200 = float(kahan(x32[:200_000]))
print(f"Kahan on 200,000 terms: {k200:.4f} vs exact {200_000 * float(np.float32(0.1)):.4f}; sequential on 200,000: {float(np.cumsum(x32[:200_000])[-1]):.4f}")
h = 1.0 / np.arange(1, n + 1, dtype=np.float64)
true_h = math.fsum(h)
fwd = float(np.cumsum(h.astype(np.float32))[-1])
bwd = float(np.cumsum(h[::-1].astype(np.float32))[-1])
print(f"harmonic sum of 1e6 terms: accurate {true_h:.7f}; float32 forwards {fwd:.7f} (error {abs(fwd - true_h):.1e}); backwards {bwd:.7f} (error {abs(bwd - true_h):.1e})")
```

```output
float32 0.1 is really 0.100000001490; exact total of a million of them 100000.0015
sequential 100958.3438 (error 958.3); pairwise 100000.0859 (error 0.084)
Kahan on 200,000 terms: 20000.0000 vs exact 20000.0003; sequential on 200,000: 19959.4941
harmonic sum of 1e6 terms: accurate 14.3927267; float32 forwards 14.3573580 (error 3.5e-02); backwards 14.3926516 (error 7.5e-05)
```

Single-precision 0.1 is really 0.100000001490116, so the exact total of a million copies is 100,000.0015. The sequential sum is wrong by about a thousand, in the third digit: once the running total reaches the thousands, each 0.1 added is rounded to the coarse spacing of floats near the total, and the errors all lean the same way. NumPy's pairwise sum is off by only 0.08, a few times the spacing of single-precision floats near 100,000 (about 0.008). Kahan's method, run on 200,000 terms in a Python loop, matches the exact total to the precision single precision can show, while the sequential sum of the same terms is already off by 40. For the harmonic series, adding backwards, from the smallest terms, gives an error of 7.5 × 10⁻⁵ against 3.5 × 10⁻² forwards, almost 500 times smaller. The order and method of summation are part of the algorithm.

## 4. Computing a variance

The variance has two equivalent formulas: the average squared deviation from the mean, (1/n) Σ (xᵢ − x̄)², and the "computational" shortcut (1/n) Σ xᵢ² − x̄². The shortcut needs only one pass through the data, but it subtracts two large, nearly equal numbers when the mean is large compared with the spread. For measurements like 10⁹ + small noise, both terms are about 10¹⁸ and their difference, about 1, is completely lost. The two-pass formula is safe, and **Welford's algorithm** achieves the same accuracy in a single pass by updating the mean and the sum of squared deviations as each value arrives, which is how streaming statistics and many libraries compute variance.

::: math
\[ \text{shortcut: } \frac1n\sum x_i^2 - \bar x^2 \ (\text{cancels}); \qquad \text{Welford: } \delta = x_k - m_{k-1},\ m_k = m_{k-1} + \frac{\delta}{k},\ S_k = S_{k-1} + \delta\,(x_k - m_k),\ \sigma^2 = \frac{S_n}{n} \]
In code: 100,000 values 10⁹ + N(0, 1) (and shifted versions with means 0, 10⁶); the variance by the shortcut, the two-pass formula and Welford's algorithm; the true variance computed from the noise alone.
:::

Predict before running: for data with mean 10⁹, can the shortcut formula give a negative variance?

```python type
rng = np.random.default_rng(222)
noise = rng.normal(0, 1, 100_000)
def welford(xs):
    m, S = 0.0, 0.0
    for k, x in enumerate(xs, start=1):
        d = x - m
        m += d / k
        S += d * (x - m)
    return S / len(xs)
rows = []
for mean in (0.0, 1e6, 1e9):
    data = mean + noise
    shortcut = np.mean(data ** 2) - np.mean(data) ** 2
    two_pass = np.mean((data - data.mean()) ** 2)
    rows.append({"mean": f"{mean:.0e}", "shortcut": f"{shortcut:.6f}", "two-pass": f"{two_pass:.6f}", "Welford": f"{welford(data):.6f}",
                 "true (noise only)": f"{np.mean((noise - noise.mean()) ** 2):.6f}"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 mean   shortcut two-pass  Welford true (noise only)
0e+00   0.998377 0.998377 0.998377          0.998377
1e+06   0.998657 0.998377 0.998377          0.998377
1e+09 256.000000 0.998377 0.998377          0.998377
```

With mean 0 all three formulas agree. With mean 10⁶, the shortcut has already lost several digits; with mean 10⁹ it returns 256, a value that is entirely rounding noise (the spacing of floats near 10¹⁸ is 128); with other data it can just as easily come out as zero or negative, an impossible variance. The two-pass formula and Welford's single-pass algorithm agree with the true variance to many digits at every mean, and the tiny differences that remain come from the fact that adding 10⁹ to each value has already rounded away its digits beyond about 10⁻⁷. Spreadsheets and calculators that once used the shortcut formula gave wrong standard deviations for data like timestamps and serial numbers.

## 5. Small rates and many periods

Compound interest at annual rate r compounded n times a year grows by (1 + r/n)ⁿ, which tends to e^r. Computed directly, it fails for large n: 1 + r/n rounds to a float near 1, losing the digits of r/n beyond the sixteenth place, and raising that rounded number to the nth power multiplies the relative error by n. Once r/n falls below about 1.1 × 10⁻¹⁶, for n beyond about 5 × 10¹⁴, 1 + r/n rounds to exactly 1 and the result is 1.

The cure is the pair of library functions **log1p(x)** = log(1 + x) and **expm1(x)** = eˣ − 1, which compute these quantities accurately for tiny x without ever forming 1 + x. Then (1 + r/n)ⁿ = exp(n · log1p(r/n)), accurate for every n. The same functions appear wherever small probabilities, rates or returns are compounded.

::: math
\[ \Big(1 + \frac rn\Big)^n = \exp\Big(n\,\operatorname{log1p}\big(\tfrac rn\big)\Big) \to e^r; \qquad \operatorname{log1p}(x) = x - \frac{x^2}{2} + \cdots,\quad \operatorname{expm1}(x) = x + \frac{x^2}{2} + \cdots \]
In code: with r = 0.05, compute (1 + r/n)ⁿ directly and with log1p for n = 10, 10³, …, 10¹⁷; compare with the limit e^r and with the exact value for finite n from a series; then compute eˣ − 1 for tiny x directly and with expm1.
:::

Predict before running: for n = 10¹⁷, what does the direct formula return?

```python type
r = 0.05
rows = []
for e in range(1, 18, 2):
    nn = 10.0 ** e
    direct = (1 + r / nn) ** nn
    good = math.exp(nn * math.log1p(r / nn))
    exact = math.exp(sum((-1) ** (k + 1) * r ** k / (k * nn ** (k - 1)) for k in range(1, 13)))
    rows.append({"n": f"1e{e}", "direct": f"{direct:.15f}", "with log1p": f"{good:.15f}",
                 "direct rel. error": f"{abs(direct - exact) / exact:.1e}", "log1p rel. error": f"{abs(good - exact) / exact:.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
print(f"limit e^r = {math.exp(r):.15f}")
for xv in (1e-5, 1e-10, 1e-15):
    print(f"x = {xv:.0e}: exp(x) - 1 = {math.exp(xv) - 1:.15e}, expm1(x) = {math.expm1(xv):.15e}")
```

```output
   n            direct        with log1p direct rel. error log1p rel. error
 1e1 1.051140132040790 1.051140132040791           1.1e-15          0.0e+00
 1e3 1.051269782331887 1.051269782331776           1.1e-13          0.0e+00
 1e5 1.051271083242487 1.051271083235140           7.0e-12          0.0e+00
 1e7 1.051271095925162 1.051271096244615           3.0e-10          0.0e+00
 1e9 1.051271100723838 1.051271096374710           4.1e-09          0.0e+00
1e11 1.051275769317030 1.051271096376011           4.4e-06          0.0e+00
1e13 1.052396831174442 1.051271096376024           1.1e-03          0.0e+00
1e15 1.000000000000000 1.051271096376024           4.9e-02          0.0e+00
1e17 1.000000000000000 1.051271096376024           4.9e-02          0.0e+00
limit e^r = 1.051271096376024
x = 1e-05: exp(x) - 1 = 1.000005000006965e-05, expm1(x) = 1.000005000016667e-05
x = 1e-10: exp(x) - 1 = 1.000000082740371e-10, expm1(x) = 1.000000000050000e-10
x = 1e-15: exp(x) - 1 = 1.110223024625157e-15, expm1(x) = 1.000000000000001e-15
```

The direct formula is accurate for small n, then loses digits steadily: by n = 10⁹ only about half the digits are right, by n = 10¹³ the answer is wrong in the third decimal place, and from n = 10¹⁵ on, 1 + r/n rounds to exactly 1 and the result is 1, as if no interest were paid at all. The log1p form is accurate to the last digit for every n and approaches e^r ≈ 1.0513 smoothly. For tiny x, exp(x) − 1 keeps only a few correct digits (at x = 10⁻¹⁵ it is wrong by about 11%), while expm1 is exact to the last digit. Whenever a formula contains 1 + (something tiny) or e^{tiny} − 1, the library's log1p and expm1 are the safe way to write it.

## Reference: rounding error and cancellation

- Unit roundoff u = 2⁻⁵³ ≈ 1.1 × 10⁻¹⁶; each operation has relative error at most u.
- Cancellation: relative error of a − b ≈ u(|a| + |b|)/|a − b|; rewrite with identities (1 − cos x = 2 sin²(x/2)).
- Quadratic roots: q = −½(b + sign(b)√(b² − 4ac)), x₁ = q/a, x₂ = c/q.
- Summation: sequential error grows like n; use pairwise, Kahan or math.fsum; add small terms first.
- Variance: never Σx²/n − x̄²; use two-pass or Welford.
- log1p and expm1 for 1 + tiny and e^{tiny} − 1; (1 + r/n)ⁿ = exp(n log1p(r/n)).

As a transfer task, find and fix the cancellation in each of these: √(x + 1) − √x for large x, (eˣ − 1 − x)/x² for small x, and the formula for the distance between two nearby points on the Earth from the spherical law of cosines (compare it with the haversine formula for points one metre apart). The next lesson separates the errors that a formula introduces from those that a problem itself magnifies: conditioning and stability.
