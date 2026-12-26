# Noise and power spectral density

Every measurement is noisy. A resistor at room temperature produces a random voltage from the thermal jostling of its electrons; a gyroscope's reading drifts; a microphone hisses; the price of a stock wanders. Noise cannot be predicted sample by sample, but it has a stable statistical shape: how its power is spread over frequency. That spread is the **power spectral density** (PSD), measured in units such as volts squared per hertz, and it is how datasheets specify noise, how engineers compare sensors and how a weak signal is found underneath noise.

This lesson estimates power spectra of random signals properly. It shows why the raw periodogram never settles down, however long the record, and puts it in physical units; averages segments with Welch's method and measures the trade-off between smoothness and resolution; generates and identifies coloured noise, pink and brown, by the slope of its spectrum; shows how a long record digs a weak tone out of noise; and measures noise the way clock and gyroscope makers do, with the Allan deviation.

Prerequisites: [cross-correlation and autocorrelation](#/notebook-lab?lesson=math-correlation-of-signals), [windowing and spectral leakage](#/notebook-lab?lesson=math-windowing-and-leakage), [the discrete Fourier transform](#/notebook-lab?lesson=math-the-dft) and [variance](#/notebook-lab?lesson=math-variance). Run the demos in order: the first one imports the libraries the rest use.

## 1. The periodogram never settles

The PSD S(f) is defined so that the power in a band of frequencies is the integral of S over that band; integrated over all frequencies it gives the signal's variance σ². For **white noise** sampled at fs, the power is spread evenly from 0 to the Nyquist frequency fs/2, so the one-sided PSD is the constant 2σ²/fs. The natural estimate from a record of N samples is the **periodogram**, |X_k|² suitably scaled. Its average over the bins is right, but each bin is wildly uncertain: for Gaussian noise, each periodogram value follows an exponential distribution, whose standard deviation equals its mean. A longer record gives more bins, more finely spaced, but each one is just as uncertain as before. The periodogram is not a consistent estimator; it must be averaged.

A physical example sets the scale. A resistor R at temperature T produces **Johnson–Nyquist noise** with a flat one-sided PSD of 4kTR V²/Hz, where k is Boltzmann's constant: about 13 nV/√Hz for 10 kΩ at room temperature.

::: math
\[ \sigma^2 = \int_0^{f_s/2} S(f)\,df, \qquad \text{white: } S = \frac{2\sigma^2}{f_s}, \qquad P_k = \frac{2|X_k|^2}{f_s N}, \qquad \frac{\operatorname{sd}(P_k)}{\operatorname{mean}(P_k)} \approx 1, \qquad S_{\text{Johnson}} = 4kTR \]
In code: compute the one-sided periodogram of white noise with σ = 1 at fs = 1,000 Hz for records of 256, 4,096 and 65,536 samples; check that its mean is 2σ²/fs and that its integral is σ², and measure the ratio of its standard deviation to its mean; then compute the Johnson noise of a 10 kΩ resistor.
:::

Predict before running: will the relative scatter of the periodogram shrink as the record grows from 256 to 65,536 samples?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal

fs = 1000.0
rng = np.random.default_rng(1)
rows = []
for N in (256, 4096, 65536):
    x = rng.normal(size=N)
    f, P = signal.periodogram(x, fs, window="boxcar", detrend=False, scaling="density")
    inner = P[1:-1]
    rows.append({"N": N, "bin spacing (Hz)": round(fs / N, 4), "mean PSD": round(inner.mean(), 5), "theory 2 sigma^2 / fs": 2 / fs,
                 "integral (variance)": round(np.sum(P) * (f[1] - f[0]), 4), "sd / mean of the bins": round(inner.std() / inner.mean(), 3)})
print(pd.DataFrame(rows).to_string(index=False))

kB, T, R, B = 1.380649e-23, 300.0, 10e3, 20e3
S_j = 4 * kB * T * R
print(f"\nJohnson noise of 10 kOhm at 300 K: {S_j:.2e} V^2/Hz = {math.sqrt(S_j) * 1e9:.1f} nV/sqrt(Hz); "
      f"over a 20 kHz audio band: {math.sqrt(S_j * B) * 1e6:.2f} microvolts RMS")
```

```output
    N  bin spacing (Hz)  mean PSD  theory 2 sigma^2 / fs  integral (variance)  sd / mean of the bins
  256            3.9062   0.00167                  0.002               0.8403                  1.044
 4096            0.2441   0.00202                  0.002               1.0076                  0.997
65536            0.0153   0.00199                  0.002               0.9928                  0.988

Johnson noise of 10 kOhm at 300 K: 1.66e-16 V^2/Hz = 12.9 nV/sqrt(Hz); over a 20 kHz audio band: 1.82 microvolts RMS
```

The mean of the periodogram is close to 2σ²/fs = 0.002 (0.0017 for the shortest record, whose own sample variance happens to be 0.84), and the sum over the bins times their spacing gives each record's variance, close to 1, so the scaling is right. But the scatter of the individual bins does not shrink at all: the ratio of standard deviation to mean stays at about 1 for 256 samples and for 65,536. A longer record only provides more bins, each as noisy as before, so a raw periodogram of noise looks like grass however much data goes into it. The 10 kΩ resistor's noise density, 12.9 nV/√Hz, amounts to about 1.8 μV over the audio band: tiny, but comparable to the signal from a microphone or a strain gauge, which is why low-noise amplifiers are rated in nV/√Hz.

::: challenge A one-sided periodogram [easy]
Write `periodogram_one_sided(x, fs)` returning (f, P) for a real array of even length N: f = np.fft.rfftfreq(N, 1/fs) and P = 2|X_k|²/(fs·N), where X = np.fft.rfft(x), except that the first value (0 Hz) and the last value (the Nyquist frequency) are not doubled.
```python starter
def periodogram_one_sided(x, fs):
    N = len(x)
    X = np.fft.rfft(x)
    return np.fft.rfftfreq(N, 1 / fs), np.abs(X)**2 / (fs * N)
```
```python solution
def periodogram_one_sided(x, fs):
    N = len(x)
    X = np.fft.rfft(x)
    P = 2 * np.abs(X)**2 / (fs * N)
    P[0] /= 2
    P[-1] /= 2
    return np.fft.rfftfreq(N, 1 / fs), P
```
```python test
_x = np.random.default_rng(71).normal(size=512)
_f, _P = periodogram_one_sided(_x, 200.0)
_fr, _Pr = signal.periodogram(_x, 200.0, window="boxcar", detrend=False, scaling="density")
assert np.allclose(_f, _fr) and np.allclose(_P, _Pr), "Must match scipy.signal.periodogram with a boxcar window."
"SUCCESS: You computed a power spectral density."
```
Hint: A one-sided spectrum folds the negative frequencies onto the positive ones, which doubles every bin except 0 Hz and the Nyquist frequency, which have no mirror image.
:::

## 2. Averaging: Welch's method

The cure for the periodogram's scatter is averaging. **Welch's method** cuts the record into segments, windows each one (a Hann window by default) to control leakage, computes each segment's periodogram and averages them. Averaging K independent estimates divides the scatter by √K. Overlapping the segments by half recovers data that the window's tapered ends would otherwise waste, giving more nearly independent segments from the same record. The price is resolution: each segment is shorter than the whole record, so its bins are wider, fs divided by the segment length. Choosing the segment length is choosing between a smooth spectrum and a sharp one.

::: math
\[ \hat S(f) = \frac{1}{K}\sum_{j=1}^{K} P^{(j)}(f), \qquad \frac{\operatorname{sd}(\hat S)}{S} \approx \frac{1}{\sqrt{K_{\text{eff}}}}, \qquad \Delta f = \frac{f_s}{\text{segment length}} \]
In code: estimate the PSD of 65,536 samples of white noise with Welch's method for segment lengths 65,536, 4,096, 1,024 and 256, with and without 50% overlap; print the number of segments, the resolution and the relative scatter of the estimate, and compare with 1/√K.
:::

Predict before running: does 50% overlap help, given that the overlapping segments share half their data?

```python type
x = np.random.default_rng(2).normal(size=65536)
rows = []
for nper in (65536, 4096, 1024, 256):
    for overlap in (0, nper // 2):
        if nper == 65536 and overlap:
            continue
        f, S = signal.welch(x, fs, window="hann", nperseg=nper, noverlap=overlap, detrend=False)
        K = 1 + (len(x) - nper) // (nper - overlap)
        inner = S[1:-1]
        rows.append({"segment length": nper, "overlap": "50%" if overlap else "none", "segments K": K,
                     "resolution (Hz)": round(fs / nper, 3), "relative scatter": round(inner.std() / inner.mean(), 3),
                     "1/sqrt(K)": round(1 / math.sqrt(K), 3), "mean PSD": round(inner.mean(), 5)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 segment length overlap  segments K  resolution (Hz)  relative scatter  1/sqrt(K)  mean PSD
          65536    none           1            0.015             0.999      1.000   0.00199
           4096    none          16            0.244             0.244      0.250   0.00200
           4096     50%          31            0.244             0.177      0.180   0.00199
           1024    none          64            0.977             0.121      0.125   0.00199
           1024     50%         127            0.977             0.083      0.089   0.00199
            256    none         256            3.906             0.063      0.062   0.00198
            256     50%         511            3.906             0.041      0.044   0.00199
```

A single segment covering the whole record keeps the periodogram's full scatter, about 1, with the finest resolution. Cutting it into 16 segments of 4,096 samples, without overlap, brings the scatter down to about 0.25, close to 1/√16, at a resolution of 0.24 Hz; 256 segments of 256 samples give a scatter of about 0.06 at a resolution of 3.9 Hz. Half overlap nearly doubles the number of segments, and the scatter falls almost exactly as 1/√K for the larger number, 0.177 against 0.180 for 31 segments: with a Hann window, whose tapered ends weight the shared samples lightly, half-overlapping segments behave nearly as independent ones. The mean level stays at 2σ²/fs throughout, since averaging changes the scatter, not the expected value. In practice, choose the segment just long enough to resolve the narrowest feature of interest, and let every remaining sample go into averaging.

## 3. Coloured noise

Not all noise is white. In **pink noise**, also called 1/f or flicker noise, the PSD falls in proportion to 1/f: every octave carries the same power. It appears in electronic components at low frequencies, in the loudness of music and speech, in heartbeat intervals and in river flows. **Brown noise**, named after Brownian motion, has a PSD proportional to 1/f²: it is the running sum of white noise, a random walk, and describes drift. On a log–log plot each colour is a straight line, with slope 0 for white, −1 for pink and −2 for brown, so the slope identifies the noise. Coloured noise can be generated by shaping white noise in frequency: multiply its spectrum by f^{−α/2} to get a PSD proportional to f^{−α}.

An AR(1) process with ρ close to 1 is a useful practical model between the two extremes: brown at high frequencies, flat below a corner frequency, where its memory runs out.

::: math
\[ S(f) \propto f^{-\alpha}: \;\; \alpha = 0 \text{ white}, \; 1 \text{ pink}, \; 2 \text{ brown}; \qquad \log S = \text{const} - \alpha\log f; \qquad \text{AR(1): } S(f) \propto \frac{1}{1 - 2\rho\cos(2\pi f/f_s) + \rho^2} \]
In code: generate white, pink and brown noise by shaping a white spectrum, and an AR(1) series with ρ = 0.99; estimate each PSD with Welch's method, written out in a few lines (Hann window, half overlap, mean removed from each segment, as SciPy does; SciPy's own welch builds a very large temporary view for records this long, which the browser's memory limit rejects); fit the slope of log S against log f between 2 and 100 Hz, and for the AR(1) series also between 20 and 200 Hz.
:::

Predict before running: which slope will the AR(1) series with ρ = 0.99 show at low frequencies, and which at high frequencies?

```python type
Nn = 2**18
rng = np.random.default_rng(3)
def coloured(alpha):
    W = np.fft.rfft(rng.normal(size=Nn))
    f = np.fft.rfftfreq(Nn, 1 / fs)
    shape = np.ones_like(f)
    shape[1:] = f[1:]**(-alpha / 2)
    shape[0] = 0
    return np.fft.irfft(W * shape, Nn)

noises = {"white": coloured(0), "pink": coloured(1), "brown": coloured(2),
          "AR(1) rho = 0.99": signal.lfilter([1.0], [1.0, -0.99], rng.normal(size=Nn))}
def welch_psd(y, nper):
    w = signal.windows.hann(nper, sym=False)
    starts = range(0, len(y) - nper + 1, nper // 2)
    P = np.mean([np.abs(np.fft.rfft((y[i:i + nper] - y[i:i + nper].mean()) * w))**2 for i in starts], axis=0)
    P = 2 * P / (fs * np.sum(w**2))
    P[0] /= 2; P[-1] /= 2
    return np.fft.rfftfreq(nper, 1 / fs), P

def slope(f, S, lo, hi):
    sel = (f >= lo) & (f <= hi)
    return np.polyfit(np.log10(f[sel]), np.log10(S[sel]), 1)[0]
rows = []
fig, ax = plt.subplots(figsize=(8, 3.5))
for name, y in noises.items():
    f, S = welch_psd(y, 8192)
    rows.append({"noise": name, "slope 2-100 Hz": round(slope(f, S, 2, 100), 2), "slope 20-200 Hz": round(slope(f, S, 20, 200), 2),
                 "slope 0.2-1 Hz": round(slope(f, S, 0.2, 1.0), 2)})
    ax.plot(np.log10(f[1:]), np.log10(S[1:] / S[1:].max()), lw=0.8, label=name)
print(pd.DataFrame(rows).to_string(index=False))
print(f"AR(1) corner frequency, where the memory runs out: (1 - rho) fs / (2 pi) = {(1 - 0.99) * fs / (2 * math.pi):.2f} Hz")
ax.set_xlabel("log10 frequency (Hz)"); ax.set_ylabel("log10 PSD (relative)"); ax.legend(fontsize=8); plt.show()
```

```output
           noise  slope 2-100 Hz  slope 20-200 Hz  slope 0.2-1 Hz
           white           -0.00             0.00            0.24
            pink           -1.02            -0.99           -0.98
           brown           -2.00            -1.99           -2.00
AR(1) rho = 0.99           -1.96            -1.96           -0.04
AR(1) corner frequency, where the memory runs out: (1 - rho) fs / (2 pi) = 1.59 Hz
```

The fitted slopes identify each colour: about 0 for white, −1 for pink and −2 for brown, in every frequency range, since these noises have no characteristic frequency. (White noise's 0.24 between 0.2 and 1 Hz comes from fitting only seven noisy bins.) The AR(1) series is different: above its corner frequency of about 1.6 Hz it falls with slope near −2, like brown noise, while far below the corner it flattens out, with a slope much closer to 0 between 0.2 and 1 Hz. A sensor whose noise looks like a random walk over seconds but levels off over minutes behaves this way. Reading the slope of a noise spectrum tells you what kind of process produces it, and what averaging can do: averaging longer helps against white noise, helps less against pink, and does not help at all against brown noise, which keeps wandering further.

## 4. A weak tone under noise

A sinusoid concentrates all its power at one frequency, while white noise spreads its power over the whole band. The longer the record, the narrower each bin, and the less noise power falls into the bin holding the tone, while the tone's power stays in that one bin. So a tone far too weak to see in the time trace stands out in the spectrum of a long enough record. The improvement, called the **processing gain**, grows in proportion to N: doubling the record adds 3 dB to the tone's height above the noise floor. Radio astronomers and gravitational-wave detectors find signals far below the noise this way.

::: math
\[ \text{tone bin: } |X_k|^2 \approx \frac{A^2N^2}{4}, \qquad \text{noise bin mean: } N\sigma^2, \qquad \frac{\text{tone}}{\text{noise floor}} \approx \frac{A^2 N}{4\sigma^2} \]
In code: bury a sinusoid of amplitude 0.05 at 125 Hz in white noise of σ = 1 (a per-sample signal-to-noise ratio of −29 dB); for records of 1,024, 8,192 and 65,536 samples, measure the height of the tone's bin above the median noise level and compare with A²N/(4σ²).
:::

Predict before running: with how many samples will the tone first stand clearly above the noise?

```python type
A, f_tone = 0.05, 125.0
print(f"per-sample signal-to-noise ratio: {10 * math.log10(A**2 / 2):.1f} dB")
rng = np.random.default_rng(5)
rows = []
for N in (1024, 8192, 65536):
    t = np.arange(N) / fs
    x = A * np.sin(2 * np.pi * f_tone * t) + rng.normal(size=N)
    P = np.abs(np.fft.rfft(x))**2
    k = int(round(f_tone * N / fs))
    floor = np.median(np.delete(P[1:-1], k - 1)) / math.log(2)
    others = np.delete(P[1:-1], [k - 2, k - 1, k])
    rows.append({"N": N, "tone above noise mean (dB)": round(10 * math.log10(P[k] / floor), 1),
                 "theory A^2 N / (4 sigma^2) (dB)": round(10 * math.log10(A**2 * N / 4), 1),
                 "largest noise bin above mean (dB)": round(10 * math.log10(others.max() / floor), 1),
                 "tone is the largest bin": bool(P[k] > others.max())})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
per-sample signal-to-noise ratio: -29.0 dB
    N  tone above noise mean (dB)  theory A^2 N / (4 sigma^2) (dB)  largest noise bin above mean (dB)  tone is the largest bin
 1024                         3.9                             -1.9                                8.7                    False
 8192                         9.4                              7.1                               11.4                    False
65536                        16.1                             16.1                               10.1                     True
```

The tone's power is far below the noise's in each sample, −29 dB. With 1,024 samples its bin sits near the noise level and is lost among bins that random noise pushes higher, since the largest of hundreds of exponentially distributed bins typically lies 8 dB or so above their mean. With 8,192 samples it is about 9 dB above the mean, against 7 dB predicted, but still not above the largest noise bins. With 65,536 samples it stands 16 dB above the mean, exactly as predicted, and is the largest bin in the spectrum. The theory adds 9 dB, 10 log₁₀ 8, for each eightfold increase in N; the measured heights rise less evenly because the noise in the tone's own bin is itself random. A weak, steady tone can always be found if you can record for long enough, which is the principle behind lock-in amplifiers and deep-space radio links.

## 5. The Allan deviation

Gyroscopes, accelerometers and atomic clocks are specified by a different noise measure. The question their users ask is: if I average my readings over a time τ, how much does the average still fluctuate? The **Allan deviation** answers it. Split the record into consecutive clusters of m samples, average each cluster, and take the RMS of the differences between successive cluster averages, divided by √2. Plotted against the averaging time on log–log axes, its slope reveals the noise type, like the slope of a PSD, but in the form an engineer needs: white noise averages down with slope −½, flicker noise gives a flat floor that no averaging can beat, and random-walk noise grows with slope +½, so averaging too long makes things worse. The bottom of the curve is the best stability the sensor can deliver and the averaging time that achieves it.

::: math
\[ \sigma_A^2(\tau) = \tfrac12\big\langle(\bar y_{j+1} - \bar y_j)^2\big\rangle, \quad \tau = m/f_s, \qquad \sigma_A \propto \tau^{-1/2}\;(\text{white}), \quad \tau^0\;(\text{flicker}), \quad \tau^{+1/2}\;(\text{random walk}) \]
In code: compute the Allan deviation of white noise, pink noise and a random walk at cluster sizes from 1 to 4,096 samples, fit each slope on log–log axes, and then combine white noise with a small random walk, as in a real gyroscope, and find the averaging time with the smallest Allan deviation.
:::

Predict before running: for the combined gyroscope-like signal, where will the best averaging time be, roughly?

```python type
def allan(y, m):
    nclust = len(y) // m
    avg = y[: nclust * m].reshape(nclust, m).mean(axis=1)
    return math.sqrt(0.5 * np.mean(np.diff(avg)**2))

rng = np.random.default_rng(9)
Na = 2**20
series = {"white": rng.normal(size=Na), "pink": coloured(1)[: 2**18], "random walk": np.cumsum(rng.normal(size=Na)) * 0.01}
ms = [1, 4, 16, 64, 256, 1024, 4096]
rows = []
for name, y in series.items():
    ad = [allan(y, m) for m in ms]
    rows.append({"noise": name, **{f"m={m}": f"{v:.3g}" for m, v in zip(ms, ad)}, "slope": round(np.polyfit(np.log10(ms), np.log10(ad), 1)[0], 2)})
print(pd.DataFrame(rows).to_string(index=False))

gyro = rng.normal(size=Na) + np.cumsum(rng.normal(size=Na)) * 0.001
ms_fine = [2**k for k in range(0, 17)]
ad_g = [allan(gyro, m) for m in ms_fine]
best = int(np.argmin(ad_g))
print(f"\nwhite noise plus a small random walk: smallest Allan deviation {ad_g[best]:.4f} at m = {ms_fine[best]} samples "
      f"(white noise alone would give {1 / math.sqrt(ms_fine[best]):.4f} there)")
```

```output
      noise     m=1    m=4   m=16   m=64  m=256 m=1024 m=4096  slope
      white       1  0.501  0.251  0.126 0.0628 0.0315 0.0133  -0.51
       pink  0.0574 0.0533 0.0529 0.0521 0.0533 0.0555  0.049  -0.01
random walk 0.00707 0.0117  0.023  0.046 0.0912  0.186  0.378   0.49

white noise plus a small random walk: smallest Allan deviation 0.0356 at m = 2048 samples (white noise alone would give 0.0221 there)
```

The slopes come out close to the theory: about −0.5 for white noise, near 0 for pink and about +0.5 for the random walk. For white noise the Allan deviation simply follows σ/√m, the standard error of a mean. For the random walk it grows with the cluster size, because the drift between clusters grows faster than averaging reduces the jitter within them. The gyroscope-like signal shows the typical bathtub: averaging first helps, as the white noise dominates, then the random walk takes over and the curve rises again, with its minimum at an averaging time of about two thousand samples. That minimum, the **bias instability** in gyroscope datasheets, is the best that sensor can do, and a navigation system that needs better must combine it with another sensor, which the Kalman filter lesson will do.

::: challenge The Allan deviation [medium]
Write `allan_deviation(y, m)` returning the non-overlapping Allan deviation at cluster size m: average each complete cluster of m consecutive samples, take the differences of successive averages, and return the square root of half their mean square.
```python starter
def allan_deviation(y, m):
    n = len(y) // m
    avg = np.asarray(y[: n * m]).reshape(n, m).mean(axis=1)
    return float(np.std(avg))
```
```python solution
def allan_deviation(y, m):
    n = len(y) // m
    avg = np.asarray(y[: n * m]).reshape(n, m).mean(axis=1)
    return float(math.sqrt(0.5 * np.mean(np.diff(avg)**2)))
```
```python test
_ramp = 0.001 * np.arange(10_000)
assert abs(allan_deviation(_ramp, 100) - 100 * 0.001 / math.sqrt(2)) < 1e-9, "A ramp's cluster averages step by m times the slope, giving m * slope / sqrt(2)."
_w = np.random.default_rng(81).normal(size=400_000)
assert abs(allan_deviation(_w, 16) - 0.25) < 0.01, "White noise with sigma 1: about 1/sqrt(16) = 0.25 at m = 16."
"SUCCESS: You computed an Allan deviation."
```
Hint: The Allan deviation uses differences between successive cluster averages, not their spread about the overall mean, which is why a steady drift gives a definite value instead of growing with the record length.
:::

## Reference: noise and power spectral density

- One-sided PSD: σ² = ∫S df; white S = 2σ²/fs; periodogram P_k = 2|X_k|²/(fs N); each bin's scatter equals its mean, whatever N is.
- Johnson noise: S = 4kTR (12.9 nV/√Hz for 10 kΩ at 300 K).
- Welch: average K windowed, overlapping segment periodograms; scatter ≈ 1/√K; resolution fs/segment length.
- Colours: S ∝ f^{−α}, α = 0 white, 1 pink, 2 brown; read α from the log–log slope; AR(1) has a corner.
- Processing gain: a tone rises above the noise floor by A²N/(4σ²); +3 dB per doubling of N.
- Allan deviation: slope −½ white, 0 flicker, +½ random walk; the minimum is the bias instability.

As a transfer task, record a minute of your phone's accelerometer lying still (or simulate one with white noise and a small random walk), compute its Welch PSD and its Allan deviation, and read off the white-noise density and the bias instability. Then estimate the PSD of a recording of rain or of a fan and decide whether it is closer to white, pink or brown noise. The next lesson applies these tools to a real engineering problem: analysing spindle vibration.
