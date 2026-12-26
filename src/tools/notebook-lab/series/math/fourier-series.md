# Fourier series

In 1807 Joseph Fourier claimed that any periodic function, even one with corners and jumps, can be written as a sum of sines and cosines whose frequencies are whole multiples of the fundamental. Mathematicians of the time doubted it; it took a century to settle exactly which functions qualify and in what sense the sum converges. The answer shaped modern analysis, and the claim itself became one of the most used tools in science and engineering: in sound, in images, in heat flow, in quantum mechanics, in the analysis of every periodic machine.

An earlier lesson built a square wave from sines, found the coefficients by orthogonality, saw the Gibbs overshoot and used Parseval's theorem to measure distortion. This lesson takes the theory further. It writes the series in its compact **complex form** and computes the coefficients accurately from samples; tames the Gibbs overshoot with smoothing; asks what the series converges to, and uses the answer to sum famous infinite series; chooses between sine and cosine series for a function on an interval; and solves the problem that Fourier invented the series for, the flow of heat in a rod.

Prerequisites: [periodic signals](#/notebook-lab?lesson=math-periodic-signals), [building signals from sines](#/notebook-lab?lesson=math-building-signals-from-sines), [complex numbers](#/notebook-lab?lesson=math-complex-numbers) and [numerical integration](#/notebook-lab?lesson=math-numerical-integration). Run the demos in order: the first one imports the libraries the rest use.

## 1. The complex form and accurate coefficients

Euler's formula e^{iθ} = cos θ + i sin θ packs a cosine and a sine into one exponential, and the Fourier series becomes a single sum over all integers n, positive and negative: x(t) = Σ cₙ e^{inω₀t}, with ω₀ = 2π/T. Orthogonality of the exponentials over a period gives each coefficient as an average, cₙ = (1/T)∫x(t)e^{−inω₀t}dt. For a real signal c₋ₙ is the complex conjugate of cₙ, so the pair combines into one real sinusoid of amplitude 2|cₙ| and phase arg cₙ. Shifting a signal in time by t₀ multiplies cₙ by e^{−inω₀t₀}: the sizes |cₙ| stay the same and only the phases turn.

To compute cₙ from N equally spaced samples, the natural rule is the trapezoid rule, which for a periodic function is just the average of x(t_k)e^{−inω₀t_k}. For a smooth periodic function it is astonishingly accurate, with errors falling faster than any power of N; for a function with a corner the error falls only like a power of N. A good test is x(t) = e^{cos 2πt}, whose coefficients are known exactly: cₙ = Iₙ(1), the modified Bessel functions.

::: math
\[ x(t) = \sum_{n=-\infty}^{\infty} c_n e^{in\omega_0 t}, \quad c_n = \frac{1}{T}\int_0^T x(t)e^{-in\omega_0 t}\,dt \approx \frac{1}{N}\sum_{k=0}^{N-1} x(t_k)e^{-in\omega_0 t_k}, \quad x(t - t_0) \leftrightarrow c_n e^{-in\omega_0 t_0} \]
In code: compute c₀ to c₄ of e^{cos 2πt} from N samples for several N and compare with the Bessel values; do the same for |sin πt| (period 1, with a corner at each zero), whose exact coefficients are 2/(π(1 − 4n²)); then check conjugate symmetry and the shift rule for a sawtooth sampled at 4,000 points, with the value 0, the midpoint, at its jump.
:::

Predict before running: how many samples are needed to get c₁ of e^{cos 2πt} correct to 10⁻¹²: 10, 100 or 1,000?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import special, sparse
from scipy.sparse import linalg as splinalg

def coeffs(x_func, N, n_values, T=1.0):
    tk = np.arange(N) * T / N
    xk = x_func(tk)
    return np.array([np.mean(xk * np.exp(-2j * np.pi * n * tk / T)) for n in n_values])

n_values = np.arange(5)
smooth = lambda t: np.exp(np.cos(2 * np.pi * t))
exact_smooth = special.iv(n_values, 1.0)
corner = lambda t: np.abs(np.sin(np.pi * t))
exact_corner = 2 / (np.pi * (1 - 4 * n_values**2))
rows = []
for N in (4, 8, 16, 32, 64, 256, 1024):
    rows.append({"samples N": N,
                 "e^cos: max error c0..c4": f"{np.max(np.abs(coeffs(smooth, N, n_values) - exact_smooth)):.1e}",
                 "|sin|: max error c0..c4": f"{np.max(np.abs(coeffs(corner, N, n_values) - exact_corner)):.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
print("exact Bessel values I_n(1):", np.round(exact_smooth, 6))

def saw(t):
    phase = (t + 0.5) % 1.0
    return np.where(np.isclose(phase, 0) | np.isclose(phase, 1), 0.0, 2 * phase - 1)
n_sym = np.arange(-3, 4)
c = coeffs(saw, 4000, n_sym)
print("\nsawtooth c_-3..c_3:", np.round(c, 4))
print("conjugate symmetry c_-n = conj(c_n):", np.allclose(c[::-1], np.conj(c)))
t0 = 0.1
c_shift = coeffs(lambda t: saw(t - t0), 4000, n_sym)
print("shift by 0.1: sizes unchanged:", np.allclose(np.abs(c_shift), np.abs(c)),
      "| phases match exp(-2 pi i n t0):", np.allclose(c_shift, c * np.exp(-2j * np.pi * n_sym * t0)))
```

```output
 samples N e^cos: max error c0..c4 |sin|: max error c0..c4
         4                 1.3e+00                 6.1e-01
         8                 2.7e-03                 1.5e-02
        16                 5.2e-13                 2.3e-03
        32                 3.9e-16                 5.3e-04
        64                 2.7e-16                 1.3e-04
       256                 2.2e-16                 8.0e-06
      1024                 2.2e-16                 5.0e-07
exact Bessel values I_n(1): [1.266066 0.565159 0.135748 0.022168 0.002737]

sawtooth c_-3..c_3: [ 0.+0.1061j -0.-0.1592j  0.+0.3183j  0.+0.j      0.-0.3183j -0.+0.1592j
  0.-0.1061j]
conjugate symmetry c_-n = conj(c_n): True
shift by 0.1: sizes unchanged: True | phases match exp(-2 pi i n t0): True
```

For the smooth function the error collapses: 4 and 8 samples are too few (errors of 1.3 and 3 × 10⁻³), but 16 give 5 × 10⁻¹³ and 32 reach rounding level, so a few dozen samples determine the first coefficients to every digit a computer holds. The function with corners converges only like 1/N²: each fourfold increase in N gains about one factor of 16, and even 1,024 samples leave errors of 5 × 10⁻⁷. The reason is the same as for the periodic trapezoid rule in the numerical integration lesson: the error comes from the high harmonics folding onto the low ones, and a smooth function has almost no high harmonics while a corner has many. The sawtooth shows the structural facts: c₀ is zero, cₙ is purely imaginary (an odd signal is made of sines), c₋ₙ is the conjugate of cₙ, and a time shift leaves every |cₙ| unchanged while turning each phase by −2πnt₀.

::: challenge A complex Fourier coefficient [easy]
Write `complex_coeff(samples, n)` returning cₙ for one period of a signal given by N equally spaced samples x(0), x(T/N), …, x((N − 1)T/N): the average of x_k e^{−2πink/N}.
```python starter
def complex_coeff(samples, n):
    N = len(samples)
    k = np.arange(N)
    return np.mean(samples * np.exp(2j * np.pi * n * k / N))
```
```python solution
def complex_coeff(samples, n):
    N = len(samples)
    k = np.arange(N)
    return np.mean(samples * np.exp(-2j * np.pi * n * k / N))
```
```python test
_k = np.arange(64) / 64
assert abs(complex_coeff(np.sin(2 * np.pi * _k), 1) - (-0.5j)) < 1e-12, "sin = (e^(it) - e^(-it))/(2i), so c_1 = -i/2."
assert abs(complex_coeff(np.cos(2 * np.pi * 3 * _k), 3) - 0.5) < 1e-12, "cos 3t contributes 1/2 to c_3."
_x = np.random.default_rng(5).normal(size=64)
assert abs(complex_coeff(_x, 0) - _x.mean()) < 1e-12, "c_0 is the mean."
"SUCCESS: You computed a complex Fourier coefficient."
```
Hint: The coefficient uses e^{−inω₀t}, with a minus sign: multiplying by it shifts frequency n down to zero, where averaging keeps it.
:::

## 2. Taming the Gibbs overshoot

The partial sums of a Fourier series overshoot every jump by about 9% of the jump, however many terms are kept, because cutting the series off abruptly after N terms is itself a kind of jump in frequency. The cure is to cut off gently. **Fejér's** method averages the partial sums S₀, S₁, …, S_N, which amounts to multiplying the n-th harmonic by the weight 1 − n/(N + 1), falling linearly to zero. Fejér proved that these averages converge for every continuous periodic function and never overshoot the function's range at all. **Lanczos's sigma factors** multiply the n-th harmonic by sinc(n/(N + 1)), a gentler taper that removes most of the overshoot while blurring the jump less.

Every taper trades overshoot against sharpness. A useful measure of sharpness is the **rise distance**, the distance over which the approximation climbs from 10% to 90% of the jump.

::: math
\[ S_N(t) = \sum_{|n| \le N} c_n e^{in\omega_0 t}, \qquad \text{Fejér: } \sum_{|n| \le N}\Big(1 - \frac{|n|}{N+1}\Big)c_n e^{in\omega_0 t}, \qquad \text{Lanczos: } \sum_{|n| \le N}\operatorname{sinc}\Big(\frac{n}{N+1}\Big)c_n e^{in\omega_0 t} \]
In code: approximate the square wave of period 1 (−1 then +1) with harmonics up to 99 by the plain partial sum, Fejér weights and Lanczos factors; measure each one's overshoot as a percentage of the jump and its 10–90% rise distance, and plot all three near the jump.
:::

Predict before running: which method has the sharpest jump, and which has the smallest overshoot?

```python type
t = np.linspace(-0.5, 0.5, 200_001)
odd = np.arange(1, 100, 2)
N_top = 100
methods = {"partial sum": np.ones(odd.size), "Fejer": 1 - odd / N_top, "Lanczos sigma": np.sinc(odd / N_top)}
rows, curves = [], {}
for name, w in methods.items():
    y = np.zeros_like(t)
    for wk, n in zip(w, odd):
        y += 4 / np.pi * wk / n * np.sin(2 * np.pi * n * t)
    curves[name] = y
    pos = t >= 0
    rise = 2 * t[pos][np.argmax(y[pos] >= 0.8)]
    rows.append({"method": name, "overshoot (% of jump)": round((y.max() - 1) / 2 * 100, 3),
                 "10-90% rise distance": round(rise, 5), "value at t = 0": round(y[t.size // 2], 6)})
print(pd.DataFrame(rows).to_string(index=False))

near = np.abs(t) < 0.06
for name, y in curves.items():
    plt.plot(t[near], y[near], label=name)
plt.axhline(1, color="k", lw=0.5); plt.xlabel("t"); plt.title("square wave near its jump, harmonics up to 99"); plt.legend()
plt.show()
```

```output
       method  overshoot (% of jump)  10-90% rise distance  value at t = 0
  partial sum                  8.951               0.00446             0.0
        Fejer                 -0.318               0.01070             0.0
Lanczos sigma                  1.187               0.00813             0.0
```

The partial sum overshoots by 8.95% of the jump, the Gibbs constant, and rises fastest, over about 0.0045 of a period. Fejér's averages do not overshoot at all: their maximum stays below 1, as Fejér's theorem guarantees, but the jump is smeared over a distance more than twice as wide. Lanczos's factors sit between: an overshoot of about 1.2% with a rise distance of about 0.008. All three pass through 0 at the jump itself, the midpoint of the two sides. The same trade-off appears whenever a spectrum is cut off: in image compression, where it shows as ringing around edges, in the design of filters, and in the windows used for spectral analysis in a later lesson, which are tapers like these applied in time instead of frequency.

## 3. What the series converges to

At a point where a piecewise smooth function is continuous, its Fourier series converges to the function's value; at a jump it converges to the **midpoint** of the jump, the average of the left and right limits. That is Dirichlet's theorem. In the sense of energy the convergence is cleaner still: the mean square error of the partial sum tends to zero for every function with finite energy, and Parseval's theorem says the mean square of the function equals the sum of |cₙ|² over all n.

These facts turn Fourier series into a machine for summing infinite series. Evaluating the square wave's series at t = 1/4, where the wave equals 1, gives Leibniz's series π/4 = 1 − 1/3 + 1/5 − …. Applying Parseval to the sawtooth x(t) = t on (−π, π) gives Euler's famous sum Σ1/n² = π²/6, the Basel problem, and applying it to the parabola x(t) = t² gives Σ1/n⁴ = π⁴/90.

::: math
\[ \text{sawtooth: } t = \sum_{n \ge 1}\frac{2(-1)^{n+1}}{n}\sin nt \;\Rightarrow\; \frac{1}{2\pi}\int_{-\pi}^{\pi} t^2\,dt = \frac{\pi^2}{3} = \frac12\sum_{n\ge1}\frac{4}{n^2} \;\Rightarrow\; \sum_{n \ge 1}\frac{1}{n^2} = \frac{\pi^2}{6} \]
In code: check the midpoint value of the square wave's partial sums at the jump; sum Leibniz's series from the square wave at t = 1/4; compute the sawtooth's and the parabola's coefficients numerically and recover π²/6 and π⁴/90 from Parseval's theorem, with the error of each partial sum.
:::

Predict before running: the coefficients of the parabola fall like 1/n², those of the sawtooth like 1/n. Which Parseval sum converges faster, and how quickly?

```python type
odd = np.arange(1, 2001, 2)
S_jump = np.sum(4 / (np.pi * odd) * np.sin(2 * np.pi * odd * 0.0))
S_quarter = np.cumsum(4 / (np.pi * odd) * np.sin(2 * np.pi * odd * 0.25))
print(f"square wave at the jump t = 0: partial sum {S_jump:.3f} (midpoint of -1 and +1)")
for K in (10, 100, 1000):
    print(f"  at t = 1/4 with {K:4d} terms: {S_quarter[K - 1]:.6f}, error {abs(S_quarter[K - 1] - 1):.1e}  (Leibniz series times 4/pi)")

M = 20_000
tt = -np.pi + (np.arange(M) + 0.5) * 2 * np.pi / M
nn = np.arange(1, 2001)
b_saw = np.array([np.mean(tt * np.sin(n * tt)) * 2 for n in nn])
a_par = np.array([np.mean(tt**2 * np.cos(n * tt)) * 2 for n in nn])
a0_par = np.mean(tt**2)
print(f"\nsawtooth b_1..b_4 = {np.round(b_saw[:4], 5)}  (exact 2(-1)^(n+1)/n)")
print(f"parabola a_0 = {a0_par:.5f} (exact pi^2/3 = {math.pi**2 / 3:.5f}), a_1..a_4 = {np.round(a_par[:4], 5)}  (exact 4(-1)^n/n^2)")
rows = []
for K in (10, 100, 1000, 2000):
    basel = (np.sum(b_saw[:K]**2) / 2) / 2
    quartic = 0.5 * np.sum(a_par[:K]**2) / 8
    rows.append({"terms K": K, "Basel estimate": round(basel, 8), "error vs pi^2/6": f"{math.pi**2 / 6 - basel:.1e}",
                 "sum 1/n^4 estimate": round(quartic, 10), "error vs pi^4/90": f"{math.pi**4 / 90 - quartic:.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
print(f"Parseval check, parabola: mean of t^4 = {np.mean(tt**4):.6f}, a_0^2 + half the sum of a_n^2 = {a0_par**2 + 0.5 * np.sum(a_par**2):.6f}")
```

```output
square wave at the jump t = 0: partial sum 0.000 (midpoint of -1 and +1)
  at t = 1/4 with   10 terms: 0.968248, error 3.2e-02  (Leibniz series times 4/pi)
  at t = 1/4 with  100 terms: 0.996817, error 3.2e-03  (Leibniz series times 4/pi)
  at t = 1/4 with 1000 terms: 0.999682, error 3.2e-04  (Leibniz series times 4/pi)

sawtooth b_1..b_4 = [ 2.      -1.       0.66667 -0.5    ]  (exact 2(-1)^(n+1)/n)
parabola a_0 = 3.28987 (exact pi^2/3 = 3.28987), a_1..a_4 = [-4.       1.      -0.44444  0.25   ]  (exact 4(-1)^n/n^2)
 terms K  Basel estimate error vs pi^2/6  sum 1/n^4 estimate error vs pi^4/90
      10        1.549768         9.5e-02            1.082037          2.9e-04
     100        1.634985         9.9e-03            1.082323          3.4e-07
    1000        1.643943         9.9e-04            1.082323          1.4e-08
    2000        1.644451         4.8e-04            1.082323          1.4e-08
Parseval check, parabola: mean of t^4 = 19.481818, a_0^2 + half the sum of a_n^2 = 19.481818
```

At the jump every partial sum is exactly 0, the midpoint, as Dirichlet's theorem says. At t = 1/4 the series converges to 1, but slowly: the error is roughly 1/(πK) after K terms, the price of the sawtooth-like 1/n decay of the square wave's coefficients. Parseval's sums behave the same way. The sawtooth's squared coefficients fall like 1/n², so the Basel estimate after K terms is short by about 1/K; the parabola's fall like 1/n⁴, so its sum is short by only about 1/(3K³), 3 × 10⁻⁷ after a hundred terms. Beyond that the remaining error of about 10⁻⁸ comes from computing the coefficients numerically, not from the series. The numerical coefficients match the exact formulas, and the Parseval check for the parabola balances. Smoothness controls everything: a smoother function has faster-decaying coefficients and faster-converging series.

## 4. Sine series or cosine series?

A function given only on an interval [0, L], such as a temperature profile along a rod, can be extended to a periodic function in more than one way, and each extension has its own Fourier series. The **odd extension** reflects f to f(−x) = −f(x) and repeats with period 2L; its series contains only sines, sin(nπx/L), and every term vanishes at x = 0 and x = L. The **even extension** reflects f to f(−x) = f(x); its series contains only cosines, cos(nπx/L), and every term has zero slope at both ends.

The choice matters because the extension can create jumps or corners that the original function does not have. For f(x) = x on [0, 1], the odd extension jumps from 1 to −1 at x = 1, so its sine coefficients fall like 1/n and the series converges slowly, with Gibbs overshoot. The even extension is a continuous triangle, so its cosine coefficients fall like 1/n². For f(x) = x(1 − x), which is zero at both ends, the odd extension is smooth enough that the sine coefficients fall like 1/n³. The physics usually decides: a rod with its ends held at zero temperature needs the sine series, and one with insulated ends, the cosine series.

::: math
\[ b_n = \frac{2}{L}\int_0^L f(x)\sin\frac{n\pi x}{L}\,dx, \qquad a_n = \frac{2}{L}\int_0^L f(x)\cos\frac{n\pi x}{L}\,dx, \quad a_0 = \frac{1}{L}\int_0^L f\,dx \]
In code: using the exact coefficients, sum the sine series of x, the cosine series of x and the sine series of x(1 − x) on [0, 1] with 5, 20 and 80 terms, and print the largest error over the interval and the error at the right end x = 1.
:::

Predict before running: with 80 terms, what is the sine series of x worth at x = 1?

```python type
xg = np.linspace(0, 1, 4001)
def series_error(kind, f_exact, coeff, K):
    n = np.arange(1, K + 1)
    basis = np.sin if kind == "sine" else np.cos
    approx = (coeff(n)[:, None] * basis(np.outer(n, np.pi * xg))).sum(axis=0)
    if kind == "cosine":
        approx += 0.5
    err = np.abs(approx - f_exact(xg))
    return err.max(), err[-1]

cases = [
    ("x, sine series", "sine", lambda x: x, lambda n: 2 * (-1.0)**(n + 1) / (n * np.pi)),
    ("x, cosine series", "cosine", lambda x: x, lambda n: 2 * ((-1.0)**n - 1) / (n * np.pi)**2),
    ("x(1-x), sine series", "sine", lambda x: x * (1 - x), lambda n: 4 * (1 - (-1.0)**n) / (n * np.pi)**3),
]
rows = []
for label, kind, f_exact, coeff in cases:
    row = {"function and series": label}
    for K in (5, 20, 80):
        mx, end = series_error(kind, f_exact, coeff, K)
        row[f"max error, {K} terms"] = f"{mx:.1e}"
    row["error at x = 1 (80 terms)"] = f"{end:.1e}"
    rows.append(row)
print(pd.DataFrame(rows).to_string(index=False))
```

```output
function and series max error, 5 terms max error, 20 terms max error, 80 terms error at x = 1 (80 terms)
     x, sine series            1.0e+00             1.0e+00             1.0e+00                   1.0e+00
   x, cosine series            3.3e-02             1.0e-02             2.5e-03                   2.5e-03
x(1-x), sine series            1.3e-03             1.2e-04             7.7e-06                   3.9e-17
```

The sine series of x never converges uniformly: at x = 1 every term is zero, so the sum is 0 while the function is 1, an error of exactly 1 however many terms are taken, and next to the end the Gibbs overshoot persists. The cosine series of the same function converges everywhere, its largest error falling roughly fourfold each time the number of terms quadruples, like 1/K. The sine series of x(1 − x) is better still, with errors falling like 1/K²: 80 terms give 8 × 10⁻⁶. Nothing about the function on [0, 1] changed between the first two rows; only the extension did. Choosing the series that matches the function's behaviour at the ends removes the artificial jump and buys accuracy for free.

::: challenge Half-range sine coefficients [medium]
Write `sine_coefficients(f, L, K, M)` returning an array of the sine coefficients b₁, …, b_K of a function f on [0, L], computed by the midpoint rule with M equal subintervals.
```python starter
def sine_coefficients(f, L, K, M):
    x = (np.arange(M) + 0.5) * L / M
    fx = f(x)
    return np.array([np.sum(fx * np.sin(n * np.pi * x / L)) * (L / M) / L for n in range(1, K + 1)])
```
```python solution
def sine_coefficients(f, L, K, M):
    x = (np.arange(M) + 0.5) * L / M
    fx = f(x)
    return np.array([2 / L * np.sum(fx * np.sin(n * np.pi * x / L)) * (L / M) for n in range(1, K + 1)])
```
```python test
_b = sine_coefficients(lambda x: np.ones_like(x), 1.0, 6, 4000)
_n = np.arange(1, 7)
assert np.allclose(_b, 2 * (1 - (-1.0)**_n) / (_n * np.pi), atol=1e-6), "f = 1: b_n = 4/(n pi) for odd n and 0 for even n."
_c = sine_coefficients(lambda x: x * (2 - x), 2.0, 5, 4000)
_m = np.arange(1, 6)
assert np.allclose(_c, 16 * (1 - (-1.0)**_m) / (_m * np.pi)**3, atol=1e-6), "f = x(2 - x) on [0, 2]: b_n = 32/(n pi)^3 for odd n."
"SUCCESS: You computed a half-range sine series."
```
Hint: The coefficient formula has 2/L in front of the integral; the midpoint rule's integral is the sum of f(x)sin(nπx/L) times the width L/M.
:::

## 5. Fourier's problem: heat in a rod

Fourier invented his series to solve the **heat equation** u_t = κu_xx, which describes temperature u(x, t) in a rod with diffusivity κ. If the ends are held at temperature zero, each sine mode sin(nπx/L) is a separate solution that keeps its shape and decays exponentially, at rate κ(nπ/L)². A general initial temperature is a sum of sine modes, so the solution is the same sum with each term multiplied by its decay factor. High modes, the sharp features, decay much faster than low ones, since the rate grows like n². That is the mathematics of heat smoothing things out: a sharp hot spot becomes a gentle hump, and after a while only the first mode is left.

The example is a rod of length 1 with κ = 0.01 and an initial hot block, u = 1 between x = 0.4 and 0.6 and 0 elsewhere. Its sine coefficients are exact: bₙ = 2(cos 0.4nπ − cos 0.6nπ)/(nπ). The series solution is checked against an independent finite-difference solution with backward Euler steps.

::: math
\[ u(x, t) = \sum_{n \ge 1} b_n\,e^{-\kappa (n\pi/L)^2 t}\sin\frac{n\pi x}{L}, \qquad b_n = \frac{2}{L}\int_0^L u(x, 0)\sin\frac{n\pi x}{L}\,dx \]
In code: evaluate the series at t = 0.1, 1 and 10 with up to 400 terms and find how many terms are needed for accuracy 10⁻³; compare with a backward Euler finite-difference solution on 400 interior points at t = 1; and plot the temperature at several times.
:::

Predict before running: how many terms does the series need at t = 10, when the heat has had time to spread?

```python type
kappa, Lr = 0.01, 1.0
xr = np.linspace(0, Lr, 401)
nmodes = np.arange(1, 401)
b = 2 * (np.cos(0.4 * nmodes * np.pi) - np.cos(0.6 * nmodes * np.pi)) / (nmodes * np.pi)
def u_series(tt, K):
    decay = np.exp(-kappa * (nmodes[:K] * np.pi / Lr)**2 * tt)
    return ((b[:K] * decay)[:, None] * np.sin(np.outer(nmodes[:K], np.pi * xr / Lr))).sum(axis=0)

rows = []
for tt in (0.1, 1.0, 10.0):
    ref = u_series(tt, 400)
    need = next(K for K in range(1, 401) if np.max(np.abs(u_series(tt, K) - ref)) < 1e-3)
    rows.append({"t": tt, "terms for 1e-3": need, "peak temperature": round(ref.max(), 4),
                 "first mode share of peak": round(b[0] * math.exp(-kappa * math.pi**2 * tt) / ref.max(), 3)})
print(pd.DataFrame(rows).to_string(index=False))

m_in = 399
h = Lr / (m_in + 1)
xi = xr[1:-1]
A = sparse.diags([np.ones(m_in - 1), -2 * np.ones(m_in), np.ones(m_in - 1)], [-1, 0, 1]) * (kappa / h**2)
dt = 1e-3
solver = splinalg.factorized((sparse.identity(m_in) - dt * A).tocsc())
u = ((xi > 0.4) & (xi < 0.6)).astype(float)
for _ in range(1000):
    u = solver(u)
print(f"t = 1: series against backward Euler finite differences, max difference {np.max(np.abs(u - u_series(1.0, 400)[1:-1])):.1e}")

for tt in (0.0, 0.1, 1.0, 3.0, 10.0):
    plt.plot(xr, u_series(tt, 400), label=f"t = {tt}")
plt.xlabel("x"); plt.ylabel("temperature"); plt.title("heat equation by Fourier series, kappa = 0.01"); plt.legend()
plt.show()
```

```output
   t  terms for 1e-3  peak temperature  first mode share of peak
 0.1              17            0.9747                     0.400
 1.0               7            0.5205                     0.685
10.0               1            0.1467                     1.000
t = 1: series against backward Euler finite differences, max difference 5.4e-03
```

The series needs many terms only at first. At t = 0.1 the block's corners are still sharp and 17 terms are needed for three-digit accuracy; by t = 1 the high modes have decayed and 7 suffice; by t = 10 a single term, the first sine mode, describes the temperature to within 10⁻³, and the profile is a pure half sine shrinking exponentially. The peak temperature falls from nearly 1 to about 0.15 as the heat flows out through the cold ends. The finite-difference solution agrees with the series to within 5 × 10⁻³, the expected error of backward Euler's first-order steps of 0.001 starting from a discontinuous profile. The heat equation smooths because it damps each harmonic by a factor that grows like e^{−n²}: diffusion is a low-pass filter. The same idea, splitting a problem into modes that evolve independently, solves the wave equation, the vibrating drum and the Schrödinger equation, and it is why the coming lessons on transforms matter so much.

## Reference: Fourier series

- Complex form: x = Σcₙe^{inω₀t}, cₙ = (1/T)∫x e^{−inω₀t}dt; real signals have c₋ₙ = conj(cₙ); a shift by t₀ multiplies cₙ by e^{−inω₀t₀}.
- From N samples: cₙ ≈ mean of x_k e^{−2πink/N}; spectrally accurate for smooth signals, algebraic (1/N^p) for corners.
- Gibbs: partial sums overshoot by about 9% of a jump. Fejér weights (1 − |n|/(N + 1)) give no overshoot but a wider rise; Lanczos sigma factors are a compromise.
- Dirichlet: convergence to the midpoint at a jump. Parseval: mean square = Σ|cₙ|²; gives Σ1/n² = π²/6, Σ1/n⁴ = π⁴/90.
- On [0, L]: sine series (odd extension, zero at the ends) or cosine series (even extension, zero slope at the ends); pick the one that avoids an artificial jump.
- Heat equation: each sine mode decays as e^{−κ(nπ/L)²t}; high modes die first.

As a transfer task, find the complex Fourier coefficients of a periodic train of narrow rectangular pulses of width w and period T, and show that their sizes follow a sinc shape whose first zero is at frequency 1/w; then check the result against periodic-signals' periodisation idea. Next, solve the heat equation for a rod with insulated ends using a cosine series, and show that the temperature tends to the average of the initial profile rather than to zero. The next lesson lets the period grow without limit, turning the series into an integral: the Fourier transform.
