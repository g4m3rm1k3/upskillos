# The Fourier transform

A Fourier series describes a periodic signal by its harmonics, at the frequencies n/T. Most signals of interest are not periodic: a single drum hit, a radar pulse, a burst of light, the shape of a slit that light passes through. The **Fourier transform** handles them by letting the period grow without limit. The harmonics crowd together, n/T becomes a continuous frequency f, and the list of coefficients becomes a function X(f), the **spectrum**, that says how much of each frequency the signal contains.

The transform is one of the most used ideas in science. It turns differentiation into multiplication, convolution into products and the far field of an antenna or a slit into a picture of its spectrum, and it contains a precise uncertainty principle: no signal can be both short in time and narrow in frequency. This lesson builds the transform from Fourier series, checks its standard pairs and properties by numerical integration, measures the uncertainty principle, compares how much bandwidth different pulse shapes waste, and predicts a diffraction pattern.

Prerequisites: [Fourier series](#/notebook-lab?lesson=math-fourier-series), [periodic signals](#/notebook-lab?lesson=math-periodic-signals), [complex numbers](#/notebook-lab?lesson=math-complex-numbers) and [numerical integration](#/notebook-lab?lesson=math-numerical-integration). Run the demos in order: the first one imports the libraries the rest use.

## 1. From series to transform

Take a single pulse p(t) and periodise it with period T, as in the periodic signals lesson. The Fourier coefficients of the periodic signal are cₙ = (1/T)∫p(t)e^{−2πint/T}dt, where the integral can run over all time because p is a single pulse. So T·cₙ is the same integral evaluated at the frequency n/T. Define the Fourier transform X(f) = ∫x(t)e^{−2πift}dt: then T·cₙ = P(n/T). The coefficients of the periodised pulse are samples of the pulse's transform, spaced 1/T apart. As T grows the samples get denser and fill in the continuous curve P(f). The inverse transform, x(t) = ∫X(f)e^{2πift}df, is the limit of the Fourier series.

For the rectangular pulse of width 1 (value 1 for |t| < ½), the transform is X(f) = sin(πf)/(πf), the **sinc** function: 1 at f = 0, with zeros at every non-zero whole number, where a whole number of cycles fits exactly inside the pulse and cancels.

::: math
\[ X(f) = \int_{-\infty}^{\infty} x(t)e^{-2\pi i f t}\,dt, \qquad x(t) = \int_{-\infty}^{\infty} X(f)e^{2\pi i f t}\,df, \qquad T c_n = P\!\left(\frac{n}{T}\right), \qquad \text{rect} \leftrightarrow \operatorname{sinc} f = \frac{\sin \pi f}{\pi f} \]
In code: compute the Fourier coefficients of the rectangular pulse periodised with T = 2, 4 and 16 from samples, multiply them by T, and compare them with sinc(n/T); plot them over the continuous sinc.
:::

Predict before running: for T = 2, which of the scaled coefficients T·cₙ will be exactly zero?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

def rect(t):
    return np.where(np.abs(t) < 0.5, 1.0, np.where(np.isclose(np.abs(t), 0.5), 0.5, 0.0))

fig, ax = plt.subplots(figsize=(8, 3.5))
fc = np.linspace(-6, 6, 1201)
ax.plot(fc, np.sinc(fc), "k", lw=1, label="sinc f (transform of the pulse)")
for T, marker in ((2, "o"), (4, "s"), (16, ".")):
    N = 4096
    tk = (np.arange(N) - N // 2) * T / N
    xk = rect(tk)
    n = np.arange(-6 * T, 6 * T + 1)
    c = np.array([np.mean(xk * np.exp(-2j * np.pi * m * tk / T)) for m in n])
    err = np.max(np.abs(T * c - np.sinc(n / T)))
    print(f"T = {T:2d}: samples at spacing 1/T = {1 / T:.4f}; max |T c_n - sinc(n/T)| = {err:.1e}; "
          f"T c_n for n = 0..4: {np.round((T * c[6 * T:6 * T + 5]).real, 4)}")
    ax.plot(n / T, (T * c).real, marker, ms=4, ls="none", label=f"T c_n, T = {T}")
ax.set_xlabel("frequency f"); ax.legend(fontsize=8); ax.set_title("Fourier coefficients of a periodised pulse sample its transform")
plt.show()
```

```output
T =  2: samples at spacing 1/T = 0.5000; max |T c_n - sinc(n/T)| = 1.4e-06; T c_n for n = 0..4: [ 1.      0.6366  0.     -0.2122 -0.    ]
T =  4: samples at spacing 1/T = 0.2500; max |T c_n - sinc(n/T)| = 5.5e-06; T c_n for n = 0..4: [1.     0.9003 0.6366 0.3001 0.    ]
T = 16: samples at spacing 1/T = 0.0625; max |T c_n - sinc(n/T)| = 8.8e-05; T c_n for n = 0..4: [1.     0.9936 0.9745 0.9432 0.9003]
```

Every scaled coefficient lies on the sinc curve, to within 10⁻⁴ or better; the small error comes from sampling a pulse with jumps, and it grows with T because fewer of the 4,096 samples land inside the pulse. For T = 2 the samples fall at f = 0, ½, 1, 3/2, …, so every coefficient with even n ≠ 0 sits on a zero of the sinc and is exactly zero: these are the missing even harmonics of a square wave with 50% duty, explained here as zeros of the pulse's spectrum. For T = 16 the samples are so dense that they trace the curve. Periodising in time samples in frequency; the transform is what remains when the period becomes infinite and the samples merge into a continuous spectrum.

::: challenge A numerical Fourier transform [easy]
Write `ft_numeric(x, t, f)` returning an array of X(f) for each frequency in the array f, approximating ∫x(t)e^{−2πift}dt by the sum of x(t_k)e^{−2πift_k} times the spacing, for samples x on the equally spaced grid t.
```python starter
def ft_numeric(x, t, f):
    return np.array([np.sum(x * np.exp(-2j * np.pi * fj * t)) for fj in f])
```
```python solution
def ft_numeric(x, t, f):
    dt = t[1] - t[0]
    return np.array([np.sum(x * np.exp(-2j * np.pi * fj * t)) * dt for fj in f])
```
```python test
_t = np.linspace(-30, 30, 60001)
_f = np.array([0.0, 0.3, 1.0])
assert np.allclose(ft_numeric(np.exp(-np.pi * _t**2), _t, _f), np.exp(-np.pi * _f**2), atol=1e-8), "exp(-pi t^2) is its own transform."
assert np.allclose(ft_numeric(np.exp(-np.abs(_t)), _t, _f), 2 / (1 + 4 * np.pi**2 * _f**2), atol=1e-5), "exp(-|t|) transforms to 2/(1 + 4 pi^2 f^2)."
"SUCCESS: You computed a Fourier transform numerically."
```
Hint: A sum approximates an integral only after multiplying by the width of each slice, dt = t[1] − t[0].
:::

## 2. Pairs and properties

A handful of transform pairs and rules covers most practical work. The Gaussian e^{−πt²} is its own transform, the only common function with that property. The two-sided exponential e^{−|t|}, a sharp cusp, transforms to the smooth **Lorentzian** 2/(1 + 4π²f²), the shape of a spectral line. The rules say what happens to the spectrum when the signal is changed. A **shift** by t₀ multiplies X by e^{−2πift₀}, turning its phase but not its size. **Scaling** time by a, as in x(at), stretches the spectrum by a and lowers it by a factor a: a faster signal has a wider spectrum. **Modulation** by cos 2πf₀t moves half the spectrum to +f₀ and half to −f₀, which is how radio carries sound at high frequency. And **differentiation** multiplies by 2πif, so derivatives amplify high frequencies, as the numerical differentiation lesson found for noise.

::: math
\[ e^{-\pi t^2} \leftrightarrow e^{-\pi f^2}, \quad e^{-|t|} \leftrightarrow \frac{2}{1 + 4\pi^2 f^2}, \quad x(t - t_0) \leftrightarrow e^{-2\pi i f t_0}X, \quad x(at) \leftrightarrow \frac{1}{|a|}X\!\left(\frac{f}{a}\right), \quad x\cos 2\pi f_0 t \leftrightarrow \tfrac12[X(f - f_0) + X(f + f_0)], \quad x' \leftrightarrow 2\pi i f X \]
In code: on a grid from −20 to 20 with spacing 0.002, compute the transforms numerically at 61 frequencies between −3 and 3, and print the largest difference from each exact pair and from each rule applied to the Gaussian.
:::

Predict before running: which pair will the numerical transform reproduce least accurately, and why?

```python type
t = np.arange(-20, 20 + 1e-9, 0.002)
f = np.linspace(-3, 3, 61)
dt = t[1] - t[0]
E = np.exp(-2j * np.pi * np.outer(f, t))
FT = lambda x: E @ x * dt

g = np.exp(-np.pi * t**2)
G = np.exp(-np.pi * f**2)
checks = {
    "Gaussian -> Gaussian": (FT(g), G),
    "exp(-|t|) -> Lorentzian": (FT(np.exp(-np.abs(t))), 2 / (1 + 4 * np.pi**2 * f**2)),
    "rect -> sinc": (FT(rect(t)), np.sinc(f)),
    "shift by 1": (FT(np.exp(-np.pi * (t - 1)**2)), np.exp(-2j * np.pi * f) * G),
    "scale x(2t)": (FT(np.exp(-np.pi * (2 * t)**2)), 0.5 * np.exp(-np.pi * (f / 2)**2)),
    "modulate by cos(2 pi 2 t)": (FT(g * np.cos(2 * np.pi * 2 * t)), 0.5 * (np.exp(-np.pi * (f - 2)**2) + np.exp(-np.pi * (f + 2)**2))),
    "derivative": (FT(-2 * np.pi * t * g), 2j * np.pi * f * G),
}
rows = [{"pair or rule": name, "max |numerical - exact|": f"{np.max(np.abs(num - ex)):.1e}"} for name, (num, ex) in checks.items()]
print(pd.DataFrame(rows).to_string(index=False))
print(f"\nshift by 1 leaves the size unchanged: max ||X| - G| = {np.max(np.abs(np.abs(checks['shift by 1'][0]) - G)):.1e}")
```

```output
             pair or rule max |numerical - exact|
     Gaussian -> Gaussian                 8.7e-16
  exp(-|t|) -> Lorentzian                 6.7e-07
             rect -> sinc                 1.0e-03
               shift by 1                 3.2e-15
              scale x(2t)                 1.1e-15
modulate by cos(2 pi 2 t)                 1.4e-15
               derivative                 3.3e-15

shift by 1 leaves the size unchanged: max ||X| - G| = 3.2e-15
```

The Gaussian pairs and all four rules are reproduced to rounding level, around 10⁻¹⁵ or better, because a smooth, rapidly decaying integrand makes the simple sum spectrally accurate, as in the Fourier series lesson. The two-sided exponential is accurate to only about 10⁻⁶, because its cusp at t = 0 makes the error fall merely like the square of the spacing. The rectangle is worse, about 10⁻³: a jump is located only to within one grid spacing, so the error is proportional to the spacing itself. Corners and jumps are exactly the features that make simple quadrature converge slowly. Each rule behaved as stated: the shifted Gaussian's spectrum has the same size and a turning phase, the compressed Gaussian has a spectrum twice as wide and half as tall, the modulated one has two half-height copies at ±2, and differentiation multiplied the spectrum by 2πif.

## 3. The uncertainty principle

Scaling showed that squeezing a signal in time spreads its spectrum. The **uncertainty principle** makes that precise. Measure the width of a signal by the standard deviation σ_t of |x(t)|², treated as a distribution, and the width of its spectrum by the standard deviation σ_f of |X(f)|². Then σ_tσ_f ≥ 1/(4π), with equality only for Gaussians. In quantum mechanics the same inequality, with Planck's constant, limits how well position and momentum can be known together; in signal processing it limits how sharply a short pulse can be tuned, and how short a narrowband filter's response can be.

The frequency width can be computed without the transform: by Parseval's theorem and the derivative rule, σ_f² equals ∫|x′|²dt/(4π²∫|x|²dt) for a real signal. That formula also shows what happens for a signal with a jump: its derivative contains a spike, ∫|x′|² is infinite, and the frequency width is infinite too, because its spectrum decays only like 1/f.

::: math
\[ \sigma_t^2 = \frac{\int t^2|x|^2\,dt}{\int |x|^2\,dt}, \qquad \sigma_f^2 = \frac{\int f^2|X|^2\,df}{\int |X|^2\,df} = \frac{\int |x'|^2\,dt}{4\pi^2\int |x|^2\,dt}, \qquad \sigma_t\,\sigma_f \ge \frac{1}{4\pi} \approx 0.0796 \]
In code: compute σ_t, σ_f and their product for Gaussians of two widths, a two-sided exponential and a triangle pulse; then compute it for the rectangular pulse on finer and finer grids, where the derivative's spike grows.
:::

Predict before running: which signal will come closest to the bound 0.0796, and what will happen to the rectangle's product as the grid is refined?

```python type
def widths(x, tg):
    d = tg[1] - tg[0]
    w = np.abs(x)**2
    energy = w.sum() * d
    mean_t = (tg * w).sum() * d / energy
    sigma_t = math.sqrt(((tg - mean_t)**2 * w).sum() * d / energy)
    dx = np.gradient(x, d)
    sigma_f = math.sqrt((np.abs(dx)**2).sum() * d / (4 * math.pi**2 * energy))
    return sigma_t, sigma_f

tg = np.arange(-30, 30, 0.001)
signals = {
    "Gaussian exp(-pi t^2)": np.exp(-np.pi * tg**2),
    "Gaussian exp(-pi (t/3)^2)": np.exp(-np.pi * (tg / 3)**2),
    "two-sided exponential": np.exp(-np.abs(tg)),
    "triangle, width 2": np.clip(1 - np.abs(tg), 0, None),
}
rows = []
for name, x in signals.items():
    st, sf = widths(x, tg)
    rows.append({"signal": name, "sigma_t": round(st, 4), "sigma_f": round(sf, 4), "product": round(st * sf, 4),
                 "product / bound": round(st * sf * 4 * math.pi, 3)})
print(pd.DataFrame(rows).to_string(index=False))
print("\nrectangle of width 1 on finer grids:")
for d in (1e-2, 1e-3, 1e-4):
    tr = np.arange(-2, 2, d)
    st, sf = widths(rect(tr), tr)
    print(f"  spacing {d:.0e}: sigma_t = {st:.4f}, sigma_f = {sf:8.2f}, product = {st * sf:7.3f}")
```

```output
                   signal  sigma_t  sigma_f  product  product / bound
    Gaussian exp(-pi t^2)   0.2821   0.2821   0.0796            1.000
Gaussian exp(-pi (t/3)^2)   0.8463   0.0940   0.0796            1.000
    two-sided exponential   0.7071   0.1591   0.1125            1.414
        triangle, width 2   0.3162   0.2756   0.0871            1.095

rectangle of width 1 on finer grids:
  spacing 1e-02: sigma_t = 0.2894, sigma_f =     1.49, product =   0.430
  spacing 1e-03: sigma_t = 0.2887, sigma_f =     4.71, product =   1.359
  spacing 1e-04: sigma_t = 0.2887, sigma_f =    14.89, product =   4.298
```

Both Gaussians sit exactly on the bound, with product 1/(4π) ≈ 0.0796: stretching one by a factor of 3 triples σ_t and divides σ_f by 3, leaving the product unchanged. The two-sided exponential and the triangle are above the bound by 41% and 10%, so the triangle, despite its corners, is closer to the Gaussian ideal than the cusped exponential. The rectangle's frequency width has no limit: every tenfold refinement of the grid multiplies σ_f by about √10, because the derivative's spike at each edge grows like 1/spacing while its square integrates to 1/spacing. A pulse with sharp edges has an infinitely wide spectrum in the RMS sense. That is not a numerical accident, and the next section shows what it costs.

::: challenge RMS width [medium]
Write `rms_width(t, x)` returning σ_t for a signal x sampled on an equally spaced grid t: the standard deviation of t weighted by |x|², about its weighted mean.
```python starter
def rms_width(t, x):
    w = np.abs(x)
    mean = np.sum(t * w) / np.sum(w)
    return math.sqrt(np.sum((t - mean)**2 * w) / np.sum(w))
```
```python solution
def rms_width(t, x):
    w = np.abs(x)**2
    mean = np.sum(t * w) / np.sum(w)
    return math.sqrt(np.sum((t - mean)**2 * w) / np.sum(w))
```
```python test
_t = np.linspace(-10, 10, 40001)
assert abs(rms_width(_t, np.exp(-np.pi * _t**2)) - 1 / math.sqrt(4 * math.pi)) < 1e-6, "For exp(-pi t^2), |x|^2 has variance 1/(4 pi)."
assert abs(rms_width(_t, np.exp(-np.pi * (_t - 2)**2)) - 1 / math.sqrt(4 * math.pi)) < 1e-6, "A shifted pulse has the same width: subtract the weighted mean."
_s = np.where(np.abs(_t) < 1, 1.0, 0.0)
assert abs(rms_width(_t, _s) - 1 / math.sqrt(3)) < 1e-3, "A rectangle on [-1, 1] has width 1/sqrt(3)."
"SUCCESS: You measured the width of a signal."
```
Hint: The weight is the energy |x|², not |x|; for a rectangle both are the same, which is why only the Gaussian tests can tell the difference.
:::

## 4. Energy and bandwidth

**Plancherel's theorem**, the transform version of Parseval, says that the energy of a signal is the same in time and in frequency: ∫|x|²dt = ∫|X|²df. So |X(f)|² is an **energy spectral density**, and the energy in a band of frequencies is its integral over that band. A practical definition of **bandwidth** is the frequency B below which 99% of the energy lies.

This decides how pulses are shaped in communication systems. Each symbol of a digital signal is sent as a pulse of some duration, and the channel has a limited bandwidth shared with others. A rectangular pulse is the obvious choice, but its sinc spectrum decays slowly and spills energy into neighbouring channels. Smoother pulses of the same duration concentrate their energy at low frequencies: the **Hann pulse** cos²(πt) on |t| < ½, which rises and falls smoothly, has a spectrum that decays like 1/f³ instead of 1/f.

::: math
\[ \int |x(t)|^2\,dt = \int |X(f)|^2\,df, \qquad B_{99}: \; \int_{-B}^{B}|X|^2\,df = 0.99\int |x|^2\,dt \]
In code: for a rectangular pulse, a Hann pulse and a triangle pulse, each lasting one time unit, compute the transform numerically up to f = 60, check Plancherel's theorem, find the 99% bandwidth, and print the energy that falls above f = 5, the "neighbouring channels".
:::

Predict before running: the rectangle's spectrum is narrowest near f = 0, with its first zero at f = 1. Will it also have the smallest 99% bandwidth?

```python type
tp = np.linspace(-0.5, 0.5, 2001)
dtp = tp[1] - tp[0]
fp = np.linspace(0, 60, 6001)
dfp = fp[1] - fp[0]
Ep = np.exp(-2j * np.pi * np.outer(fp, tp))
pulses = {
    "rectangle": np.where(np.isclose(np.abs(tp), 0.5), 0.5, 1.0),
    "triangle": 1 - 2 * np.abs(tp),
    "Hann cos^2(pi t)": np.cos(np.pi * tp)**2,
}
rows = []
fig, ax = plt.subplots(figsize=(8, 3.5))
for name, x in pulses.items():
    X = Ep @ x * dtp
    S = np.abs(X)**2
    energy_t = np.sum(x**2) * dtp
    cum = 2 * np.cumsum(S) * dfp - S[0] * dfp
    B99 = fp[np.argmax(cum >= 0.99 * energy_t)]
    above5 = 1 - cum[np.searchsorted(fp, 5.0)] / energy_t
    rows.append({"pulse": name, "energy in time": round(energy_t, 5), "energy in frequency (to f = 60)": round(cum[-1], 5),
                 "99% bandwidth B99": round(B99, 2), "share of energy above f = 5": f"{above5:.1e}"})
    ax.semilogy(fp, S / S[0], label=name)
print(pd.DataFrame(rows).to_string(index=False))
ax.set_ylim(1e-10, 2); ax.set_xlim(0, 20); ax.set_xlabel("f"); ax.set_ylabel("|X(f)|^2, relative"); ax.legend(); ax.set_title("energy spectra of one-unit pulses")
plt.show()
```

```output
           pulse  energy in time  energy in frequency (to f = 60)  99% bandwidth B99 share of energy above f = 5
       rectangle         0.99975                          0.99830               9.73                     2.0e-02
        triangle         0.33333                          0.33333               1.30                     2.6e-04
Hann cos^2(pi t)         0.37500                          0.37500               1.41                     4.4e-06
```

Plancherel's theorem holds: the energy computed from the spectrum, up to f = 60, matches the energy in time to the digits shown for the smooth pulses and to within the rectangle's slowly decaying tail. Yet the rectangle, whose central lobe is the narrowest, needs a 99% bandwidth of 9.7, against 1.3 for the triangle and 1.4 for the Hann pulse, and it leaves 2% of its energy above f = 5, spilling into neighbouring channels, against 3 × 10⁻⁴ for the triangle and 4 × 10⁻⁶ for the Hann pulse. The triangle edges ahead on the 99% measure, but the Hann pulse is far cleaner in the distant tails. The plot shows why: the rectangle's spectrum falls like 1/f², a straight slow decline on the log scale, while the triangle falls like 1/f⁴ and the Hann pulse like 1/f⁶. Smooth pulses cost a slightly wider main lobe and save enormously in the tails, which is why practical modems, Wi-Fi and mobile networks shape their pulses smoothly, and why the window functions of spectral analysis, a later lesson, have the same shapes.

## 5. Diffraction: a transform made of light

When light from a laser passes through an aperture and lands on a distant screen, the pattern it makes is the Fourier transform of the aperture. Each point of the aperture sends out a wave, and in a direction at angle θ the wave from position x arrives with an extra path x sin θ, a phase shift of 2πx sin θ/λ. Adding all of them up is exactly the Fourier transform of the aperture function A(x), evaluated at the spatial frequency s = sin θ/λ. The brightness on the screen is the squared size of that transform. This **Fraunhofer diffraction** is how X-ray crystallography reads the structure of molecules and how optical systems are analysed.

A single slit of width a transforms to a sinc, so the pattern has its first dark band where sin θ = λ/a. Two slits of width a, separated by d, transform to the same sinc multiplied by a cosine with period 1/d, by the shift rule, so bright fringes appear every λ/d inside the single-slit envelope.

::: math
\[ U(s) = \int A(x)e^{-2\pi i x s}\,dx, \quad s = \frac{\sin\theta}{\lambda}, \quad I = |U|^2; \qquad \text{single slit: } I \propto \operatorname{sinc}^2(as), \quad \text{double: } I \propto \operatorname{sinc}^2(as)\cos^2(\pi d s) \]
In code: for red light (λ = 633 nm), a slit of width a = 50 μm and a pair of such slits 250 μm apart, compute the diffraction pattern on a screen 1 m away by the numerical transform; locate the first dark band of the single slit and the first bright fringe beside the centre for the double slit, and compare with λ/a and λ/d.
:::

Predict before running: the double slit has d = 5a. How many bright fringes fit inside the central lobe of the single-slit envelope?

```python type
lam, a, d, screen = 633e-9, 50e-6, 250e-6, 1.0
xa = np.linspace(-200e-6, 200e-6, 8001)
dxa = xa[1] - xa[0]
single = (np.abs(xa) <= a / 2).astype(float)
double = ((np.abs(xa - d / 2) <= a / 2) | (np.abs(xa + d / 2) <= a / 2)).astype(float)
y_screen = np.linspace(-0.03, 0.03, 3001)
s = np.sin(np.arctan(y_screen / screen)) / lam
Es = np.exp(-2j * np.pi * np.outer(s, xa))
I1 = np.abs(Es @ single * dxa)**2; I1 /= I1.max()
I2 = np.abs(Es @ double * dxa)**2; I2 /= I2.max()

right = y_screen > 0
y_r, I1_r = y_screen[right], I1[right]
first_dark = y_r[np.argmax((I1_r[1:-1] < I1_r[:-2]) & (I1_r[1:-1] < I1_r[2:])) + 1]
print(f"single slit: first dark band at {first_dark * 1000:.2f} mm; lambda/a x 1 m = {lam / a * screen * 1000:.2f} mm")
peaks = np.where((I2[1:-1] > I2[:-2]) & (I2[1:-1] > I2[2:]) & (I2[1:-1] > 0.02))[0] + 1
off_centre = np.abs(y_screen[peaks])[np.abs(y_screen[peaks]) > 1e-4]
spacing = off_centre.min()
inside = np.sum(np.abs(y_screen[peaks]) < lam / a * screen)
print(f"double slit: first fringe beside the centre at {spacing * 1000:.2f} mm; lambda/d x 1 m = {lam / d * screen * 1000:.2f} mm; "
      f"{inside} bright fringes inside the central lobe")
plt.figure(figsize=(8, 3.5))
plt.plot(y_screen * 1000, I2, lw=0.8, label="two slits"); plt.plot(y_screen * 1000, I1, "k--", lw=1, label="one slit (envelope)")
plt.xlabel("position on screen (mm)"); plt.ylabel("intensity"); plt.legend(); plt.title("Fraunhofer diffraction, 633 nm, 1 m away")
plt.show()
```

```output
single slit: first dark band at 12.66 mm; lambda/a x 1 m = 12.66 mm
double slit: first fringe beside the centre at 2.50 mm; lambda/d x 1 m = 2.53 mm; 9 bright fringes inside the central lobe
```

The single slit's first dark band appears at 12.66 mm from the centre, exactly λ/a times the screen distance: a whole number of wavelengths of path difference fits across the slit, and the waves cancel, just as a whole number of cycles inside the rectangular pulse made its transform vanish. The double slit's first bright fringe beside the centre is at 2.50 mm, just inside λ/d = 2.53 mm, because the falling single-slit envelope pulls each maximum slightly towards the centre; the cosine factor alone would put it exactly at λ/d. Nine bright fringes fit inside the central lobe: the fringes at ±5 spacings would sit exactly on the envelope's zeros and are missing, because d = 5a. The whole experiment is the transform's shift rule made visible: two copies of a slit, shifted by ±d/2, multiply the slit's spectrum by 2cos(πds). Measuring the fringe spacing gives the slit separation, and measuring the envelope gives the slit width, which is how diffraction patterns reveal structure too small to see.

## Reference: the Fourier transform

- X(f) = ∫x e^{−2πift}dt; x(t) = ∫X e^{2πift}df. A periodised pulse has T·cₙ = P(n/T).
- Pairs: rect ↔ sinc; e^{−πt²} ↔ e^{−πf²}; e^{−|t|} ↔ 2/(1 + 4π²f²).
- Rules: shift ↔ phase factor e^{−2πift₀}; x(at) ↔ X(f/a)/|a|; modulation moves the spectrum to ±f₀; derivative ↔ multiply by 2πif.
- Uncertainty: σ_tσ_f ≥ 1/(4π), equality for Gaussians; jumps make σ_f infinite.
- Plancherel: ∫|x|² = ∫|X|²; B99 bandwidth; smooth pulses (Hann) waste far less bandwidth than rectangles.
- Fraunhofer diffraction: far field = transform of the aperture at s = sin θ/λ; slit zeros at λ/a, double-slit fringes every λ/d.

As a transfer task, compute the transform of a damped oscillation e^{−t/τ}cos(2πf₀t) for t ≥ 0, show that its spectrum is a peak at f₀ of width 1/(πτ) at half height, and use it to explain why a bell that rings for a long time has a sharply defined pitch. Then find the diffraction pattern of a grating with 10 slits and compare the sharpness of its fringes with the double slit's. The next lesson brings the transform to sampled data: the discrete Fourier transform.
