# Sampling theory and reconstruction

The sampling theorem promises something that sounds impossible: if a signal contains no frequencies at or above half the sampling rate, its samples determine it completely, including every value between them. The earlier sampling lesson met the theorem, rebuilt a signal with sinc pulses, and saw aliasing, decimation and quantisation. This lesson asks why the theorem is true and what it takes to use it in real equipment, where records are finite, converters hold each value as a step, signals sit at high frequencies and clocks are not perfect.

It derives the theorem from the Fourier transform of a sampled signal, which turns out to be the original spectrum repeated at every multiple of the sampling rate; compares the practical interpolation kernels that replace the ideal, infinitely long sinc; measures the droop and the images produced by a digital-to-analogue converter's staircase output; samples a narrowband radio-style signal far below twice its frequency without losing it; and computes how much noise clock jitter adds to fast signals.

Prerequisites: [sampling and aliasing](#/notebook-lab?lesson=math-sampling-and-aliasing), [the Fourier transform](#/notebook-lab?lesson=math-the-fourier-transform), [the discrete Fourier transform](#/notebook-lab?lesson=math-the-dft) and [periodic signals](#/notebook-lab?lesson=math-periodic-signals). Run the demos in order: the first one imports the libraries the rest use.

## 1. Why the theorem is true: sampling copies the spectrum

Sampling x(t) every T = 1/fs seconds keeps the values x(nT). The spectrum of those samples, X_s(f) = Σₙ x(nT)e^{−2πifnT}, is periodic in f with period fs, because adding fs to f changes each exponential by e^{−2πin} = 1. The **Poisson summation formula** says exactly what it is: T·X_s(f) equals the sum of copies of the original spectrum shifted by every whole multiple of fs. This is the periodisation of the periodic signals lesson, done in frequency.

If X(f) is zero outside (−fs/2, fs/2), the copies do not overlap, and on that interval T·X_s is X itself: the samples' spectrum contains the original spectrum untouched, so the original signal can be recovered by keeping only that interval, which is exactly what the sinc formula does. If the signal has energy beyond fs/2, the neighbouring copies overlap the central one, and the overlap, added in with the original, is aliasing. Once added, it cannot be separated again.

::: math
\[ T\sum_{n} x(nT)e^{-2\pi i f nT} = \sum_{m} X(f - m f_s), \qquad X = 0 \text{ outside } |f| < \tfrac{f_s}{2} \;\Rightarrow\; T X_s(f) = X(f) \text{ for } |f| < \tfrac{f_s}{2} \]
In code: sample the Gaussian e^{−πt²}, whose spectrum is e^{−πf²}, at fs = 1, 2 and 4; compute T·X_s(f) on −fs/2 < f < fs/2; check Poisson's formula against the sum of shifted spectra, and measure how far T·X_s is from the true spectrum, which is the aliasing error.
:::

Predict before running: the Gaussian's spectrum is never exactly zero, so some aliasing always occurs. How small is it at fs = 4?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal, interpolate

rows = []
fig, ax = plt.subplots(figsize=(8, 3.5))
for fs in (1.0, 2.0, 4.0):
    T = 1 / fs
    n = np.arange(-200, 201)
    xs = np.exp(-np.pi * (n * T)**2)
    f = np.linspace(-fs / 2, fs / 2, 401)
    TXs = T * (np.exp(-2j * np.pi * np.outer(f, n * T)) @ xs)
    copies = sum(np.exp(-np.pi * (f - m * fs)**2) for m in range(-50, 51))
    rows.append({"fs": fs, "Poisson formula error": f"{np.max(np.abs(TXs - copies)):.1e}",
                 "aliasing error max |T X_s - X|": f"{np.max(np.abs(TXs - np.exp(-np.pi * f**2))):.1e}",
                 "spectrum at f = fs/2": f"{math.exp(-np.pi * (fs / 2)**2):.1e}"})
    ax.plot(f, TXs.real, label=f"T X_s, fs = {fs}")
fw = np.linspace(-2, 2, 401)
ax.plot(fw, np.exp(-np.pi * fw**2), "k--", label="true spectrum")
ax.set_xlabel("f"); ax.legend(); ax.set_title("spectrum of the samples against the true spectrum"); plt.show()
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 fs Poisson formula error aliasing error max |T X_s - X| spectrum at f = fs/2
1.0               6.7e-16                        4.6e-01              4.6e-01
2.0               3.3e-16                        4.3e-02              4.3e-02
4.0               3.3e-16                        3.5e-06              3.5e-06
```

Poisson's formula holds to rounding level at every sampling rate: the samples' spectrum really is the sum of shifted copies. How much those copies pollute the central interval depends on how much of the true spectrum lies beyond fs/2. The largest error always sits at the edge f = ±fs/2, where the neighbouring copy is as tall as the original, so it equals the spectrum's value there. At fs = 1 that is 0.46, and the samples misrepresent the signal badly; at fs = 2 it is 0.043; at fs = 4 it is only 3.5 × 10⁻⁶. In practice no signal is perfectly band-limited, and the theorem's "no frequencies above fs/2" becomes "so little energy above fs/2 that the aliasing is below the noise", which is the job of the anti-aliasing filter before the converter.

## 2. Practical reconstruction kernels

The ideal reconstruction adds a sinc pulse for every sample. A sinc decays only like 1/t, so cutting the sum off after a few samples on each side leaves large errors, and using every sample of a long record is expensive. Practical interpolators use a short **kernel** instead. Linear interpolation uses a triangle two samples wide; cubic interpolation uses a smooth cubic piece; the **Lanczos kernel** sinc(x)·sinc(x/a) for |x| < a is a sinc tapered smoothly to zero over a samples on each side, the windowing idea of the Fourier transform lesson applied to interpolation. Image resizing software offers exactly these choices.

The test signal is a band-limited random signal, a sum of 40 sinusoids with frequencies up to 0.4 fs, sampled 2.5 times per cycle of its highest frequency. Each method rebuilds it between the samples in the middle of a long record.

::: math
\[ \hat x(t) = \sum_n x[n]\,K(f_s t - n), \qquad K_{\text{linear}}(u) = \max(0, 1 - |u|), \qquad K_{\text{Lanczos}}(u) = \operatorname{sinc}(u)\operatorname{sinc}(u/a)\;\; (|u| < a) \]
In code: rebuild the signal at 2,000 points between samples 400 and 600 by linear interpolation, a cubic spline, the plain sinc cut off at 8 samples on each side, Lanczos kernels with a = 2, 4, 8 and 16, and the full sinc sum over all 1,000 samples; print the largest error of each.
:::

Predict before running: is the plain sinc cut off at 8 samples better or worse than the Lanczos kernel with a = 8?

```python type
rng = np.random.default_rng(8)
freqs = rng.uniform(0, 0.4, 40)
phases = rng.uniform(0, 2 * np.pi, 40)
amps = rng.uniform(0.5, 1.0, 40) / 40
sig = lambda t: np.sum(amps[:, None] * np.cos(2 * np.pi * freqs[:, None] * np.atleast_1d(t)[None, :] + phases[:, None]), axis=0)
n = np.arange(1000)
samples = sig(n)
t_eval = np.linspace(400, 600, 2000)
truth = sig(t_eval)

def kernel_interp(kernel, half_width):
    out = np.zeros_like(t_eval)
    base = np.floor(t_eval).astype(int)
    for j in range(-half_width + 1, half_width + 1):
        idx = base + j
        out += samples[idx] * kernel(t_eval - idx)
    return out

lanczos = lambda a: (lambda u: np.where(np.abs(u) < a, np.sinc(u) * np.sinc(u / a), 0.0))
results = {
    "linear": np.interp(t_eval, n, samples),
    "cubic spline": interpolate.CubicSpline(n, samples)(t_eval),
    "sinc cut off at 8": kernel_interp(np.sinc, 8),
}
for a in (2, 4, 8, 16):
    results[f"Lanczos a = {a}"] = kernel_interp(lanczos(a), a)
results["full sinc, all 1000 samples"] = np.sinc(t_eval[:, None] - n[None, :]) @ samples
rows = [{"method": k, "max error": f"{np.max(np.abs(v - truth)):.1e}"} for k, v in results.items()]
print(pd.DataFrame(rows).to_string(index=False))
print(f"signal RMS {np.sqrt(np.mean(truth**2)):.3f}")
```

```output
                     method max error
                     linear   5.3e-02
               cubic spline   1.4e-02
          sinc cut off at 8   8.7e-03
              Lanczos a = 2   3.0e-02
              Lanczos a = 4   5.1e-03
              Lanczos a = 8   8.3e-04
             Lanczos a = 16   2.0e-04
full sinc, all 1000 samples   4.6e-05
signal RMS 0.082
```

Linear interpolation is poor at 2.5 samples per cycle, with errors of 0.05 on a signal of RMS 0.08, because it cuts every peak; the cubic spline is about four times better. The plain sinc cut off after 8 samples is surprisingly weak: chopping the slowly decaying sinc abruptly leaves errors comparable to the cubic spline. The Lanczos kernel with the same reach is ten times better, 8 × 10⁻⁴, because its smooth taper avoids the abrupt cut, and its error keeps falling as a grows. With a = 2 it is worse than a spline: a kernel that short cannot approximate a sinc. The full sinc over all 1,000 samples is far better still, though still not perfect, because even 400 samples away the missing samples beyond the record contribute a little. The lesson is that the ideal formula needs to be approximated with care: taper rather than truncate, and use as many neighbours as the accuracy requires. Oversampling helps too, since a signal sampled well above its Nyquist rate is smooth between samples and easy to interpolate.

::: challenge The Lanczos kernel [easy]
Write `lanczos_kernel(u, a)` returning, for an array u, the values sinc(u)·sinc(u/a) where |u| < a and 0 elsewhere, using NumPy's normalised np.sinc.
```python starter
def lanczos_kernel(u, a):
    return np.sinc(u)
```
```python solution
def lanczos_kernel(u, a):
    u = np.asarray(u, dtype=float)
    return np.where(np.abs(u) < a, np.sinc(u) * np.sinc(u / a), 0.0)
```
```python test
_u = np.array([0.0, 1.0, 2.0, 0.5, 2.5, 3.5])
_k = lanczos_kernel(_u, 3)
assert abs(_k[0] - 1) < 1e-12 and abs(_k[1]) < 1e-12 and abs(_k[2]) < 1e-12, "1 at 0 and 0 at every other whole number."
assert abs(_k[3] - np.sinc(0.5) * np.sinc(0.5 / 3)) < 1e-12, "Tapered by sinc(u/a) inside the window."
assert _k[5] == 0.0 and abs(_k[4]) > 0, "Zero outside |u| < a, non-zero inside."
"SUCCESS: You wrote the Lanczos kernel."
```
Hint: Use np.where(np.abs(u) < a, np.sinc(u) * np.sinc(u / a), 0.0).
:::

## 3. The converter's staircase

A digital-to-analogue converter does not emit sinc pulses. It holds each sample's value until the next one arrives, producing a staircase. This **zero-order hold** is a convolution of the ideal samples with a rectangular pulse one sample period long, so by the convolution theorem its spectrum is the sampled spectrum multiplied by the rectangle's transform, a sinc: |H(f)| = |sinc(f/fs)|. That has two consequences. The wanted band **droops**: a tone at frequency f comes out with amplitude sinc(f/fs), falling to 2/π, about −3.9 dB, at the Nyquist frequency. And the copies of the spectrum at fs ± f, the **images**, are not removed, only weakened by the same sinc, so an analogue reconstruction filter is needed to remove them.

The standard remedy is **oversampling**: interpolate digitally to a higher rate before the converter. The droop at the signal's frequency becomes smaller, and the images move far away, where a simple analogue filter removes them easily.

::: math
\[ y(t) = \sum_n x[n]\,\operatorname{rect}\!\Big(\frac{t - nT - T/2}{T}\Big) \;\Rightarrow\; |Y(f)| = |X_s(f)|\,\Big|\operatorname{sinc}\frac{f}{f_s}\Big|, \qquad \operatorname{sinc}\tfrac12 = \tfrac{2}{\pi} \approx -3.92\text{ dB} \]
In code: build the staircase output for a tone at 0.1, 0.25 and 0.4 times the sampling rate (1,000 samples, so each tone and image completes a whole number of cycles) on a time grid 64 times finer, measure the amplitude of the tone and of its first image at fs − f with the FFT, and compare with sinc(f/fs) and sinc((fs − f)/fs); then repeat with the signal first interpolated to 4 times the rate.
:::

Predict before running: a tone at 0.4 fs. How strong will its image at 0.6 fs be, compared with the tone itself?

```python type
fs_dac = 1.0
over = 64
Ns = 1000
def staircase_amplitudes(f_tone, rate_factor=1):
    rate = fs_dac * rate_factor
    n = np.arange(Ns * rate_factor)
    x = np.cos(2 * np.pi * f_tone * n / rate)
    y = np.repeat(x, over)
    Y = np.abs(np.fft.rfft(y)) * 2 / y.size
    fgrid = np.fft.rfftfreq(y.size, 1 / (rate * over))
    amp = lambda fq: Y[np.argmin(np.abs(fgrid - fq))]
    return amp(f_tone), amp(rate - f_tone)

rows = []
for f_tone in (0.1, 0.25, 0.4):
    tone, image = staircase_amplitudes(f_tone)
    tone4, image4 = staircase_amplitudes(f_tone, 4)
    rows.append({"tone f/fs": f_tone, "tone amplitude": round(tone, 4), "sinc(f/fs)": round(float(np.sinc(f_tone)), 4),
                 "droop (dB)": round(20 * math.log10(tone), 2), "image at fs - f": round(image, 4),
                 "sinc((fs-f)/fs)": round(float(np.sinc(1 - f_tone)), 4),
                 "4x oversampled: droop (dB)": round(20 * math.log10(tone4), 2), "first image at 4fs - f": round(image4, 4)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 tone f/fs  tone amplitude  sinc(f/fs)  droop (dB)  image at fs - f  sinc((fs-f)/fs)  4x oversampled: droop (dB)  first image at 4fs - f
      0.10          0.9836      0.9836       -0.14           0.1093           0.1093                       -0.01                  0.0256
      0.25          0.9003      0.9003       -0.91           0.3002           0.3001                       -0.06                  0.0663
      0.40          0.7569      0.7568       -2.42           0.5046           0.5046                       -0.14                  0.1093
```

The measured amplitudes follow the sinc exactly. A tone at 0.1 fs loses almost nothing, 0.14 dB, but one at 0.4 fs comes out at 0.757 of its intended amplitude, a droop of 2.4 dB, and its image at 0.6 fs has amplitude 0.505: two thirds as strong as the tone itself, a loud unwanted tone just above the Nyquist frequency that an analogue filter must remove while leaving 0.4 fs untouched, a very steep requirement. With four times oversampling the same tones droop by at most 0.15 dB, and the first image moves out to near 4 fs, where it is weaker (about 0.1 or less) and so far from the signal that a gentle filter suffices. This is why audio converters oversample by factors of 8 to 256 and why the curve of a converter's frequency response falls slightly towards the top of its band.

## 4. Sampling a high-frequency band slowly

The theorem as usually stated asks for a rate above twice the highest frequency present. What it really needs is that the copies of the spectrum do not overlap. A signal confined to a narrow band far from zero, such as a radio signal occupying 1,000 to 1,020 Hz (scaled down here from megahertz), has a spectrum with a lot of empty space, and a much lower sampling rate can fold the band down without any copy landing on another. This is **bandpass sampling**, or undersampling, used in software radios to digitise a high-frequency channel directly.

The band from f_L to f_H, of width B = f_H − f_L, folds without overlap if it fits inside one **Nyquist zone**, one of the intervals [(n − 1)fs/2, nfs/2]. That gives the allowed rates 2f_H/n ≤ fs ≤ 2f_L/(n − 1) for whole numbers n up to f_H/B, and at best a rate of about 2B, independent of how high the band sits.

::: math
\[ \frac{2 f_H}{n} \le f_s \le \frac{2 f_L}{n - 1}, \qquad n = 1, 2, \dots, \Big\lfloor \frac{f_H}{f_H - f_L} \Big\rfloor \]
In code: list a few allowed sampling ranges for the band 1,000–1,020 Hz; sample an amplitude-modulated 1,010 Hz carrier, whose message is a 3 Hz wobble of its amplitude, at an allowed 79 Hz and a forbidden 81 Hz; and recover the message from the samples with the analytic signal, comparing it with the true envelope.
:::

Predict before running: the carrier is at 1,010 Hz and the samples come only 79 times a second. Where in the samples' spectrum will the carrier appear?

```python type
fL, fH = 1000.0, 1020.0
n_max = int(fH // (fH - fL))
zones = [(n, 2 * fH / n, 2 * fL / (n - 1)) for n in range(2, n_max + 1)]
print(f"band {fL:.0f}-{fH:.0f} Hz: allowed zones up to n = {n_max}; a few of them:")
for n, lo, hi in zones[-6:]:
    print(f"  n = {n:2d}: {lo:7.3f} <= fs <= {hi:7.3f}")

envelope = lambda t: 1 + 0.5 * np.cos(2 * np.pi * 3 * t)
for fs_bp in (79.0, 81.0):
    tb = np.arange(0, 20, 1 / fs_bp)
    xb = envelope(tb) * np.cos(2 * np.pi * 1010 * tb)
    alias_f = abs(1010 - fs_bp * round(1010 / fs_bp))
    band_lo = abs(fL - fs_bp * round(1010 / fs_bp)); band_hi = abs(fH - fs_bp * round(1010 / fs_bp))
    env_est = np.abs(signal.hilbert(xb))
    mid = (tb > 2) & (tb < 18)
    err = np.max(np.abs(env_est[mid] - envelope(tb[mid])))
    ok = any(lo <= fs_bp <= hi for _, lo, hi in zones)
    print(f"fs = {fs_bp:.0f} Hz (allowed: {ok}): carrier appears at {alias_f:.0f} Hz, band folds to {min(band_lo, band_hi):.0f}-{max(band_lo, band_hi):.0f} Hz "
          f"(Nyquist {fs_bp / 2:.1f}); envelope error {err:.3f}")
```

```output
band 1000-1020 Hz: allowed zones up to n = 51; a few of them:
  n = 46:  44.348 <= fs <=  44.444
  n = 47:  43.404 <= fs <=  43.478
  n = 48:  42.500 <= fs <=  42.553
  n = 49:  41.633 <= fs <=  41.667
  n = 50:  40.800 <= fs <=  40.816
  n = 51:  40.000 <= fs <=  40.000
fs = 79 Hz (allowed: True): carrier appears at 17 Hz, band folds to 7-27 Hz (Nyquist 39.5); envelope error 0.000
fs = 81 Hz (allowed: False): carrier appears at 38 Hz, band folds to 28-48 Hz (Nyquist 40.5); envelope error 0.499
```

The allowed zones get narrower as n grows, down to a single rate of 40 Hz at n = 51, twice the bandwidth: in principle a 20 Hz-wide band can be captured with 40 samples per second, however high it sits. At 79 Hz, inside the zone for n = 26, the 1,010 Hz carrier folds to 17 Hz and the whole band to 7–27 Hz, comfortably below the Nyquist frequency of 39.5 Hz, and the envelope recovered from the samples matches the 3 Hz message to three decimal places. At 81 Hz, which lies in no zone, the band folds to 28–48 Hz, straddling the Nyquist frequency of 40.5 Hz, so the part above 40.5 folds back over the rest; the envelope recovered is badly wrong. Bandpass sampling works only with the right rate and only with a filter that removes everything outside the band first, because every other zone folds onto the same place.

::: challenge Allowed bandpass sampling rates [medium]
Write `bandpass_rates(f_low, f_high)` returning a list of (n, fs_min, fs_max) tuples for n = 2, 3, …, ⌊f_high/(f_high − f_low)⌋, with fs_min = 2·f_high/n and fs_max = 2·f_low/(n − 1).
```python starter
def bandpass_rates(f_low, f_high):
    n_max = int(f_high // (f_high - f_low))
    return [(n, 2 * f_low / n, 2 * f_high / (n - 1)) for n in range(2, n_max + 1)]
```
```python solution
def bandpass_rates(f_low, f_high):
    n_max = int(f_high // (f_high - f_low))
    return [(n, 2 * f_high / n, 2 * f_low / (n - 1)) for n in range(2, n_max + 1)]
```
```python test
_z = bandpass_rates(1000.0, 1020.0)
assert len(_z) == 50 and _z[0][0] == 2 and _z[-1][0] == 51, "n runs from 2 to 51 for this band."
assert abs(_z[24][1] - 2040 / 26) < 1e-9 and abs(_z[24][2] - 80.0) < 1e-9, "n = 26: from 78.46 to 80 Hz."
assert all(lo <= hi + 1e-9 for _, lo, hi in _z), "Every allowed range must have fs_min <= fs_max."
"SUCCESS: You found the allowed bandpass sampling rates."
```
Hint: The lowest allowed rate in zone n comes from the top of the band, 2f_high/n, and the highest from the bottom, 2f_low/(n − 1).
:::

## 5. Clock jitter

The theorem assumes samples taken at exactly equal intervals. A real clock wobbles by a tiny random amount, its **jitter**. Sampling at t + δ instead of t records x(t + δ) ≈ x(t) + x′(t)δ, so the error is the signal's slope times the timing error. A sine of amplitude A and frequency f has slopes up to 2πfA, and averaging over a cycle, the error's RMS is 2πfAσ_j/√2 for a jitter with standard deviation σ_j. Relative to the signal's RMS A/√2, that gives a **signal-to-noise ratio** of −20 log₁₀(2πfσ_j) decibels. It depends on frequency: the same clock that is perfect for audio can ruin a radio-frequency converter.

Converters are rated in **effective number of bits** (ENOB): the SNR that the quantisation lesson linked to the number of bits, 6.02N + 1.76 dB, read backwards. A clock with jitter σ_j limits every converter it drives to the ENOB that its jitter SNR allows, however many bits the converter has.

::: math
\[ x(t + \delta) - x(t) \approx x'(t)\,\delta, \qquad \text{SNR}_{\text{jitter}} = -20\log_{10}(2\pi f\sigma_j)\text{ dB}, \qquad \text{ENOB} = \frac{\text{SNR} - 1.76}{6.02} \]
In code: sample sine waves of 1 kHz, 100 kHz and 10 MHz with a clock whose instants have random errors of standard deviation 1 ns; measure the SNR from the difference between jittered and ideal samples; compare with the formula, and convert both to effective bits.
:::

Predict before running: with 1 ns of jitter, how many effective bits can a converter achieve on a 10 MHz signal?

```python type
sigma_j = 1e-9
rng = np.random.default_rng(12)
rows = []
for f_sig in (1e3, 1e5, 1e7):
    fs_j = 4 * f_sig
    tj = np.arange(200_000) / fs_j + 0.123 / f_sig
    jitter = rng.normal(0, sigma_j, tj.size)
    ideal = np.sin(2 * np.pi * f_sig * tj)
    jittered = np.sin(2 * np.pi * f_sig * (tj + jitter))
    snr_measured = 10 * math.log10(np.mean(ideal**2) / np.mean((jittered - ideal)**2))
    snr_formula = -20 * math.log10(2 * math.pi * f_sig * sigma_j)
    rows.append({"signal frequency": f"{f_sig:.0e} Hz", "SNR measured (dB)": round(snr_measured, 1), "SNR formula (dB)": round(snr_formula, 1),
                 "effective bits": round((snr_measured - 1.76) / 6.02, 1)})
print(pd.DataFrame(rows).to_string(index=False))
print(f"jitter needed for 16 effective bits at 10 MHz: {10**(-(6.02 * 16 + 1.76) / 20) / (2 * math.pi * 1e7) * 1e12:.2f} ps")
```

```output
signal frequency  SNR measured (dB)  SNR formula (dB)  effective bits
        1e+03 Hz              104.0             104.0            17.0
        1e+05 Hz               64.0              64.0            10.3
        1e+07 Hz               24.1              24.0             3.7
jitter needed for 16 effective bits at 10 MHz: 0.20 ps
```

The measured signal-to-noise ratios match the formula to a fraction of a decibel. At 1 kHz, 1 ns of jitter is harmless: an SNR of 104 dB allows about 17 effective bits. Every hundredfold rise in frequency costs 40 dB, so at 100 kHz the same clock allows 64 dB, about 10 bits, and at 10 MHz only 24 dB, under 4 effective bits. A 16-bit converter at 10 MHz would need jitter of about 0.2 picoseconds, which is why high-speed converters are specified together with their clocks and why low-jitter oscillators are expensive. Timing errors and value errors are two faces of the same limitation: what the samples can tell you is set by the weakest part of the chain.

## Reference: sampling theory and reconstruction

- Poisson summation: T·Σx(nT)e^{−2πifnT} = Σ X(f − mfs). The samples' spectrum is the original repeated every fs; overlap is aliasing.
- Reconstruction: ideal sinc decays like 1/t; prefer tapered kernels (Lanczos) or splines to a truncated sinc; oversampling makes interpolation easier.
- Zero-order hold: |H| = |sinc(f/fs)|; droop −3.9 dB at fs/2; images at kfs ± f; oversample to reduce droop and push images away.
- Bandpass sampling: 2f_H/n ≤ fs ≤ 2f_L/(n − 1); rate about 2B suffices for a band of width B.
- Jitter SNR = −20 log₁₀(2πfσ_j) dB; ENOB = (SNR − 1.76)/6.02.

As a transfer task, design the sampling for an FM radio channel 200 kHz wide centred at 10.7 MHz: find the lowest allowed bandpass sampling rate, and the jitter needed for 12 effective bits. Then take an audio clip sampled at 8 kHz, upsample it to 48 kHz with a Lanczos kernel and with linear interpolation, and compare the energy each leaves at the image frequencies above 4 kHz. The next lesson studies the windows that make finite records behave: windowing and spectral leakage.
