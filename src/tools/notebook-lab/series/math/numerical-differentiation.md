# Numerical differentiation and its errors

The lesson on [the derivative and its rules](#/notebook-lab?lesson=math-derivative-rules) showed the basic dilemma of finite differences: a smaller step h reduces the truncation error of (f(x + h) − f(x − h))/(2h) but increases the rounding error, because f(x + h) and f(x − h) cancel. The best a central difference can do in double precision is about ten correct digits, at h ≈ 10⁻⁵. This lesson goes further: how to build a difference formula for any derivative from any set of points, how to squeeze far more accuracy out of a few evaluations, a trick that removes the cancellation completely, a method with exponential accuracy for periodic functions, and how to differentiate noisy measurements.

The unifying idea is that every differentiation formula comes from approximating f by a polynomial near x and differentiating the polynomial. The more points the polynomial uses, and the better placed they are, the higher the order of accuracy; the formula's weights decide how much rounding error and noise it amplifies.

Prerequisites: [the derivative and its rules](#/notebook-lab?lesson=math-derivative-rules), [polynomial interpolation](#/notebook-lab?lesson=math-interpolation) and [Taylor series](#/notebook-lab?lesson=math-taylor-series). Run the demos in order: the first one imports the libraries the rest use.

## 1. Difference formulas from Taylor series

Suppose we want f⁽ᵏ⁾(x) from values f(x + sⱼh) at offsets s₀, s₁, …. Expand each value in a Taylor series: f(x + sh) = Σₘ f⁽ᵐ⁾(x)(sh)ᵐ/m!. A weighted sum Σ wⱼ f(x + sⱼh) equals hᵏ f⁽ᵏ⁾(x) plus higher-order terms if the weights satisfy Σ wⱼ sⱼᵐ = k! when m = k and 0 for the other m from 0 up to (number of points − 1). That is a small Vandermonde system, the same one as in interpolation, and solving it produces every classical formula: central, one-sided for use at a boundary, five-point, and second-derivative stencils.

::: math
\[ f^{(k)}(x) \approx \frac{1}{h^k}\sum_j w_j f(x + s_jh), \qquad \sum_j w_j s_j^{\,m} = \begin{cases} k! & m = k\\ 0 & m \ne k\end{cases} \quad (m = 0, \ldots, N - 1) \]
In code: weights for the first derivative on offsets (−1, 0, 1), (0, 1, 2) and (−2, −1, 0, 1, 2), and for the second derivative on (−1, 0, 1); then each formula's error for f = sin at x = 1 as h halves, and the observed order of accuracy.
:::

Predict before running: what will the weights be for the first derivative from the one-sided offsets 0, 1, 2?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from fractions import Fraction
from scipy import signal

def fd_weights(offsets, k):
    s = np.asarray(offsets, float)
    N = len(s)
    A = np.vander(s, N, increasing=True).T
    rhs = np.zeros(N); rhs[k] = math.factorial(k)
    return np.linalg.solve(A, rhs)
stencils = [("first, central (-1,0,1)", (-1, 0, 1), 1), ("first, one-sided (0,1,2)", (0, 1, 2), 1),
            ("first, five-point (-2..2)", (-2, -1, 0, 1, 2), 1), ("second, central (-1,0,1)", (-1, 0, 1), 2)]
x0 = 1.0
exact = {1: math.cos(x0), 2: -math.sin(x0)}
for name, offs, k in stencils:
    w = fd_weights(offs, k)
    errs = []
    for h in (0.1, 0.05, 0.025, 0.0125):
        approx = sum(wj * math.sin(x0 + sj * h) for wj, sj in zip(w, offs)) / h ** k
        errs.append(abs(approx - exact[k]))
    orders = [math.log2(errs[i] / errs[i + 1]) for i in range(3)]
    print(f"{name:27s}: weights {[str(Fraction(v).limit_denominator(100)) for v in w]}, errors {[f'{e:.1e}' for e in errs]}, order {orders[-1]:.2f}")
```

```output
first, central (-1,0,1)    : weights ['-1/2', '0', '1/2'], errors ['9.0e-04', '2.3e-04', '5.6e-05', '1.4e-05'], order 2.00
first, one-sided (0,1,2)   : weights ['-3/2', '2', '-1/2'], errors ['1.6e-03', '4.2e-04', '1.1e-04', '2.8e-05'], order 1.98
first, five-point (-2..2)  : weights ['1/12', '-2/3', '0', '2/3', '-1/12'], errors ['1.8e-06', '1.1e-07', '7.0e-09', '4.4e-10'], order 4.00
second, central (-1,0,1)   : weights ['1', '-2', '1'], errors ['7.0e-04', '1.8e-04', '4.4e-05', '1.1e-05'], order 2.00
```

The solver reproduces the textbook stencils: (−½, 0, ½) for the central difference, (−3/2, 2, −1/2) for the one-sided formula used at a boundary, (1/12, −2/3, 0, 2/3, −1/12) for the five-point formula, and (1, −2, 1) for the second derivative. Halving h divides the errors by 4 for the second-order formulas and by 16 for the five-point formula, the observed orders 2 and 4 matching the number of Taylor terms each set of weights cancels. With one small linear solve, a formula can be built for any derivative from any arrangement of points, such as the irregular points near the edge of a grid.

::: challenge Finite-difference weights [medium]
Write `stencil(offsets, k)` returning the weights w such that Σ wⱼ f(x + sⱼh)/hᵏ approximates f⁽ᵏ⁾(x), by solving Σⱼ wⱼ sⱼᵐ = k! δₘₖ for m = 0, …, N − 1.
```python starter
def stencil(offsets, k):
    s = np.asarray(offsets, float)
    N = len(s)
    A = np.vander(s, N, increasing=True).T
    rhs = np.zeros(N); rhs[k] = 1.0
    return np.linalg.solve(A, rhs)
```
```python solution
def stencil(offsets, k):
    s = np.asarray(offsets, float)
    N = len(s)
    A = np.vander(s, N, increasing=True).T
    rhs = np.zeros(N); rhs[k] = math.factorial(k)
    return np.linalg.solve(A, rhs)
```
```python test
assert np.allclose(stencil([-1, 0, 1], 1), [-0.5, 0, 0.5]), "Central first derivative."
assert np.allclose(stencil([-1, 0, 1], 2), [1, -2, 1]), "Central second derivative: needs the 2! on the right."
assert np.allclose(stencil([-2, -1, 0, 1, 2], 3), [-0.5, 1, 0, -1, 0.5]), "Central third derivative."
"SUCCESS: You derived difference formulas."
```
Hint: The k-th Taylor term carries 1/k!, so to isolate f⁽ᵏ⁾ the weighted sum of sᵏ must equal k!, not 1.
:::

## 2. Richardson extrapolation

The central difference D(h) has an error with a known form: D(h) = f′(x) + c₂h² + c₄h⁴ + ⋯. Computing D(h) and D(h/2) and combining them as (4D(h/2) − D(h))/3 cancels the h² term, leaving an error of order h⁴. Repeating the idea on the new values cancels h⁴, and so on, building a triangular table in which each column is two orders more accurate. This is **Richardson extrapolation**; applied systematically with error estimates it is Ridders' method. Its strength is that it reaches high accuracy without ever using a tiny h, so it stays clear of the cancellation that ruins small steps.

::: math
\[ D_{i,0} = D(h/2^i), \qquad D_{i,j} = \frac{4^{j}D_{i,j-1} - D_{i-1,j-1}}{4^{j} - 1} \]
In code: the Richardson table for f(x) = eˣ sin x at x = 1, starting from h = 0.4 and halving five times; the error of each entry; compare with the best plain central difference over all h.
:::

Predict before running: will the best entry of the table be more or less accurate than the best plain central difference, about 10⁻¹¹?

```python type
f = lambda x: math.exp(x) * math.sin(x)
df_true = math.exp(1.0) * (math.sin(1.0) + math.cos(1.0))
def central(f, x, h):
    return (f(x + h) - f(x - h)) / (2 * h)
levels = 6
D = np.zeros((levels, levels))
for i in range(levels):
    D[i, 0] = central(f, 1.0, 0.4 / 2 ** i)
    for j in range(1, i + 1):
        D[i, j] = (4 ** j * D[i, j - 1] - D[i - 1, j - 1]) / (4 ** j - 1)
err = np.where(np.tril(np.ones((levels, levels))) > 0, np.abs(D - df_true), np.nan)
print("errors of the Richardson table (rows: h = 0.4 / 2^i, columns: extrapolation level):")
print(pd.DataFrame(err).map(lambda v: "" if np.isnan(v) else f"{v:.1e}").to_string())
best_plain = min(abs(central(f, 1.0, 10.0 ** -e) - df_true) for e in np.arange(1, 12, 0.25))
print(f"best Richardson entry {np.nanmin(err):.1e}; best plain central difference over all h {best_plain:.1e}; evaluations used by the table {2 * levels}")
```

```output
errors of the Richardson table (rows: h = 0.4 / 2^i, columns: extrapolation level):
         0        1        2        3        4        5
0  4.7e-02
1  1.1e-02  8.0e-04
2  2.7e-03  5.0e-05  8.5e-08
3  6.8e-04  3.1e-06  1.3e-09  2.6e-11
4  1.7e-04  2.0e-07  2.0e-11  1.0e-13  8.9e-16
5  4.3e-05  1.2e-08  2.9e-13  2.4e-14  2.4e-14  2.4e-14
best Richardson entry 8.9e-16; best plain central difference over all h 3.9e-12; evaluations used by the table 12
```

Each column of the table is far more accurate than the one before: the first column is the plain central difference, with errors falling by 4 per row, the second falls by 16, and the corner entries reach errors near 10⁻¹⁴, using only twelve function evaluations and steps no smaller than 0.0125. The best plain central difference, even with the ideal h chosen after the fact, is about a thousand times worse, because it must use a small step to beat truncation error and then suffers cancellation. Richardson extrapolation turns knowledge of the error's form into accuracy, and the same idea drives Romberg integration and extrapolation methods for differential equations.

## 3. The complex-step derivative

If f is an analytic function that can be evaluated with complex numbers, there is a way to compute f′(x) with no cancellation at all. Expand f(x + ih) for a real x and a tiny real h: f(x + ih) = f(x) + ih f′(x) − h² f″(x)/2 − i h³ f‴(x)/6 + ⋯. The imaginary part is h f′(x) − h³ f‴(x)/6 + ⋯, so f′(x) ≈ Im f(x + ih)/h with error of order h², and there is no subtraction anywhere. The step can therefore be made absurdly small, such as h = 10⁻²⁰⁰, and the result is accurate to the last digit. Aerospace engineers use the **complex-step method** to get exact sensitivities from large simulation codes simply by switching their variables to complex numbers.

::: math
\[ f'(x) = \frac{\operatorname{Im} f(x + ih)}{h} + O(h^2), \qquad \text{no subtraction, so any tiny } h \text{ works} \]
In code: the classic test function f(x) = eˣ/√(sin³x + cos³x) at x = 1.5 (with exact derivative from the quotient rule); forward, central and complex-step derivatives for h from 10⁻¹ down to 10⁻¹⁶, and the complex step with h = 10⁻²⁰⁰.
:::

Predict before running: at h = 10⁻¹², which of the three methods will still have more than ten correct digits?

```python type
fc = lambda z: np.exp(z) / np.sqrt(np.sin(z) ** 3 + np.cos(z) ** 3)
def fc_prime(x):
    s, c = math.sin(x), math.cos(x)
    g = s ** 3 + c ** 3
    dg = 3 * s * s * c - 3 * c * c * s
    return math.exp(x) / math.sqrt(g) - math.exp(x) * dg / (2 * g ** 1.5)
xt = 1.5
true = fc_prime(xt)
rows = []
for e in (1, 2, 4, 6, 8, 10, 12, 14, 16):
    h = 10.0 ** -e
    fwd = (fc(xt + h) - fc(xt)) / h
    cen = (fc(xt + h) - fc(xt - h)) / (2 * h)
    cs = np.imag(fc(complex(xt, h))) / h
    rows.append({"h": f"1e-{e}", "forward error": f"{abs(fwd - true) / abs(true):.1e}", "central error": f"{abs(cen - true) / abs(true):.1e}",
                 "complex-step error": f"{abs(cs - true) / abs(true):.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
cs_tiny = np.imag(fc(complex(xt, 1e-200))) / 1e-200
print(f"complex step with h = 1e-200: {cs_tiny:.16f}; exact {true:.16f}; relative error {abs(cs_tiny - true) / abs(true):.1e}")
```

```output
    h forward error central error complex-step error
 1e-1       1.3e-01       1.3e-02            1.3e-02
 1e-2       1.2e-02       1.3e-04            1.3e-04
 1e-4       1.2e-04       1.3e-08            1.3e-08
 1e-6       1.2e-06       1.4e-10            1.3e-12
 1e-8       2.5e-08       8.4e-09            0.0e+00
1e-10       3.5e-06       2.0e-07            0.0e+00
1e-12       2.7e-04       5.4e-05            0.0e+00
1e-14       3.0e-02       7.9e-03            2.2e-16
1e-16       1.0e+00       1.0e+00            0.0e+00
complex step with h = 1e-200: 4.0534278938986210; exact 4.0534278938986201; relative error 2.2e-16
```

The forward and central differences follow the familiar V shape: their errors shrink until h is around 10⁻⁸ and 10⁻⁶ respectively, then grow again as cancellation takes over, and at h = 10⁻¹⁶ they are useless. The complex-step error falls like h² and then stays at the level of rounding, about 10⁻¹⁶, for every smaller h, because nothing cancels. Even h = 10⁻²⁰⁰ gives the derivative to all sixteen digits. The only requirement is that every operation in f works on complex numbers and is analytic (no abs, no comparisons on the value), which is why the method fits code written with NumPy-style vectorised maths.

::: challenge The complex-step derivative [easy]
Write `complex_step(f, x, h=1e-30)` returning Im f(x + ih)/h, where f accepts complex numbers.
```python starter
def complex_step(f, x, h=1e-30):
    return float(np.real((f(x + 1e-8) - f(x)) / 1e-8))
```
```python solution
def complex_step(f, x, h=1e-30):
    return float(np.imag(f(complex(x, h))) / h)
```
```python test
assert abs(complex_step(np.exp, 1.0) - math.e) < 1e-15, "The derivative of e^x at 1, to the last digit."
assert abs(complex_step(lambda z: z ** 3 - 2 * z, 2.0) - 10.0) < 1e-13, "A polynomial."
assert abs(complex_step(lambda z: np.sin(z) / z, 1.0) - (math.cos(1) - math.sin(1))) < 1e-15, "A quotient, still exact."
"SUCCESS: You differentiated without cancellation."
```
Hint: Evaluate f at the complex number x + ih and take the imaginary part divided by h.
:::

## 4. Spectral differentiation of periodic functions

For a smooth periodic function sampled at N equally spaced points on [0, 2π), the best derivative estimate does not use a local stencil at all. The discrete Fourier transform writes the samples as a sum of waves e^{ikx}; differentiating each wave multiplies it by ik; transforming back gives the derivative at every point at once. Because a smooth periodic function's Fourier coefficients decay exponentially, the error of this **spectral differentiation** also decays exponentially in N, reaching rounding level with a few dozen points, while finite differences improve only like N⁻² or N⁻⁴.

::: math
\[ f(x_j) = \sum_k \hat f_k e^{ikx_j} \implies f'(x_j) \approx \sum_k ik\,\hat f_k e^{ikx_j}; \qquad \text{error } O(\rho^{-N}) \text{ for analytic periodic } f \]
In code: f(x) = e^{sin x} on [0, 2π) with N = 8 to 128 points; maximum derivative error for the second-order and fourth-order periodic central differences and for FFT differentiation (with the Nyquist mode set to zero).
:::

Predict before running: how many points will the FFT need to reach an error of 10⁻¹²?

```python type
fp = lambda x: np.exp(np.sin(x))
dfp = lambda x: np.cos(x) * np.exp(np.sin(x))
rows = []
for N in (8, 16, 24, 32, 64, 128):
    x = 2 * np.pi * np.arange(N) / N
    h = 2 * np.pi / N
    y = fp(x)
    d2 = (np.roll(y, -1) - np.roll(y, 1)) / (2 * h)
    d4 = (-np.roll(y, -2) + 8 * np.roll(y, -1) - 8 * np.roll(y, 1) + np.roll(y, 2)) / (12 * h)
    k = np.fft.fftfreq(N, d=1 / N)
    k[N // 2] = 0
    dfft = np.real(np.fft.ifft(1j * k * np.fft.fft(y)))
    rows.append({"N": N, "2nd-order FD": f"{np.abs(d2 - dfp(x)).max():.1e}", "4th-order FD": f"{np.abs(d4 - dfp(x)).max():.1e}",
                 "FFT": f"{np.abs(dfft - dfp(x)).max():.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
  N 2nd-order FD 4th-order FD     FFT
  8      3.4e-01      1.4e-01 4.3e-03
 16      9.4e-02      1.6e-02 1.8e-07
 24      4.5e-02      3.6e-03 9.6e-13
 32      2.6e-02      1.1e-03 2.9e-15
 64      6.5e-03      7.6e-05 1.1e-14
128      1.6e-03      4.8e-06 2.1e-14
```

The finite differences improve steadily, by factors of 4 and 16 per doubling of N, so even the fourth-order formula needs 128 points for about 10⁻⁶. The FFT derivative improves exponentially: by N = 24 it is near 10⁻¹², and by N = 32 it reaches rounding level. This is why spectral methods dominate simulations of turbulence, weather on a sphere and wave propagation when the solution is smooth and the domain periodic. The catch is that the function must be smooth and periodic: a jump or a non-periodic function produces Gibbs oscillations that spoil the whole result.

## 5. Differentiating noisy data

Every difference formula has weights that sum to zero and grow like 1/hᵏ, so applied to data with random noise of size σ it produces noise of size about σ/h in a first derivative. Shrinking h, which reduces truncation error for exact data, makes noisy data worse. The remedy is to fit a smooth function locally before differentiating. The **Savitzky–Golay** filter fits a low-degree polynomial by least squares to each window of 2m + 1 points and takes the polynomial's derivative at the centre; it is a fixed set of weights, like a stencil, but spread over many points, so the noise averages out. A wider window reduces the noise but blurs genuine features, the same bias–variance trade-off as smoothing splines.

::: math
\[ \text{noise in } \frac{y_{i+1} - y_{i-1}}{2h} \approx \frac{\sigma}{\sqrt2\,h}; \qquad \text{Savitzky–Golay: least-squares polynomial of degree } p \text{ on } 2m + 1 \text{ points, differentiated at the centre} \]
In code: 1,001 samples of sin(3x) + 0.3 sin(17x) on [0, 2π] with noise σ = 0.01; the derivative by central differences and by Savitzky–Golay filters of degree 3 with windows of 11, 31, 61 and 151 points; the RMS error against the true derivative.
:::

Predict before running: for this noise level, will the plain central difference's error in the derivative be smaller or larger than 1?

```python type
rng = np.random.default_rng(227)
xs = np.linspace(0, 2 * np.pi, 1001)
dx = xs[1] - xs[0]
clean = np.sin(3 * xs) + 0.3 * np.sin(17 * xs)
dtrue = 3 * np.cos(3 * xs) + 5.1 * np.cos(17 * xs)
y = clean + rng.normal(0, 0.01, xs.size)
inner = slice(80, -80)
rms = lambda d: float(np.sqrt(np.mean((d[inner] - dtrue[inner]) ** 2)))
rows = [{"method": "central difference", "RMS error": round(rms(np.gradient(y, dx)), 4)}]
for w in (11, 31, 61, 151):
    rows.append({"method": f"Savitzky-Golay, degree 3, window {w}", "RMS error": round(rms(signal.savgol_filter(y, w, 3, deriv=1, delta=dx)), 4)})
print(f"step h = {dx:.5f}; predicted noise in the central difference sigma / (sqrt(2) h) = {0.01 / (math.sqrt(2) * dx):.3f}")
print(pd.DataFrame(rows).to_string(index=False))
```

```output
step h = 0.00628; predicted noise in the central difference sigma / (sqrt(2) h) = 1.125
                              method  RMS error
                  central difference     1.0969
 Savitzky-Golay, degree 3, window 11     0.4027
 Savitzky-Golay, degree 3, window 31     0.0941
 Savitzky-Golay, degree 3, window 61     0.5880
Savitzky-Golay, degree 3, window 151     4.0737
```

With h ≈ 0.006, the central difference turns noise of 0.01 into derivative noise of about 1.1, as predicted, swamping the true derivative's fine detail. Savitzky–Golay filters do far better: a window of 31 points cuts the error by more than a factor of ten. Wider still and the error rises again, to 0.59 with 61 points and 4.1 with 151, because a cubic fitted over 151 points (about a radian) cannot follow the fast sin(17x) component and smooths it away; the true derivative's amplitude-5.1 wiggle is simply erased. The best window balances noise against blurring and depends on how fast the true signal varies, which is why derivative estimates from measured data should always state how they were smoothed.

## Reference: numerical differentiation

- Stencil weights from Taylor series: Σ wⱼ sⱼᵐ = k! δₘₖ; reproduces central, one-sided, five-point and second-derivative formulas.
- Richardson extrapolation: D_{i,j} = (4ʲ D_{i,j−1} − D_{i−1,j−1})/(4ʲ − 1); high accuracy without tiny h.
- Complex step: f′(x) ≈ Im f(x + ih)/h, no cancellation, h can be 10⁻²⁰⁰.
- Spectral (FFT) differentiation: exponential accuracy for smooth periodic functions.
- Noisy data: difference formulas amplify noise by about 1/h; smooth first (Savitzky–Golay, smoothing splines).

As a transfer task, estimate the acceleration of a falling object from position measurements taken every 0.01 s with 1 mm noise, using the second-derivative stencil, Richardson extrapolation and a Savitzky–Golay filter with deriv=2, and compare each with the true 9.81 m/s². Then use the complex-step method to compute the sensitivity of the landing distance of a projectile with air drag to its launch angle, by running an RK4 simulation with a complex angle. The next lesson turns to integrals and the most accurate ways of computing them: Gaussian and adaptive quadrature.
