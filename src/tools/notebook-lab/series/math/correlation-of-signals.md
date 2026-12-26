# Cross-correlation and autocorrelation

Two microphones hear the same voice a fraction of a millisecond apart; the difference says where the speaker stands. A radar sends out a pulse and listens for a faint copy of it hidden in noise; the copy's arrival time gives the distance to the aircraft. A sensor's readings are each a little like the one before; that resemblance decides how many readings are really independent. All three are questions about how much one signal resembles another, or itself, at different time shifts, and the tool for all of them is **correlation**: slide one signal along another, multiply and add.

The periodic signals lesson used autocorrelation to find a period. This lesson develops correlation as a measurement tool. It estimates a time delay to a fraction of a sample and turns it into a direction; detects a known pulse in heavy noise with a matched filter and shows why radars send chirps; connects the autocorrelation to the power spectrum and computes both fast; measures how correlation between successive samples shrinks the effective size of a data set; and shows how two unrelated trending series can appear strongly correlated.

Prerequisites: [convolution](#/notebook-lab?lesson=math-convolution), [periodic signals](#/notebook-lab?lesson=math-periodic-signals), [the discrete Fourier transform](#/notebook-lab?lesson=math-the-dft) and [correlation](#/notebook-lab?lesson=math-correlation). Run the demos in order: the first one imports the libraries the rest use.

## 1. Measuring a delay

The **cross-correlation** of x and y at lag k is r_xy[k] = Σₙ x[n]y[n + k]: the similarity of x with y shifted back by k samples. If y is a delayed, noisy copy of x, the products line up best at the true delay, and r_xy has its peak there. It differs from convolution only in that nothing is flipped. The noise in the two signals is unrelated, so it adds products of random sign that largely cancel over a long record.

The peak falls at a whole number of samples, but the true delay usually does not, so the delay is refined by fitting a parabola through the peak and its two neighbours, as for frequency estimation in the DFT lesson. With two microphones a distance d apart, a sound arriving from angle θ reaches one of them later by d sin θ / c, where c is the speed of sound, so the delay gives the direction.

::: math
\[ r_{xy}[k] = \sum_n x[n]\,y[n + k], \qquad \hat k = \arg\max_k r_{xy}[k] + \frac{\tfrac12(r_{-} - r_{+})}{r_{-} - 2r_0 + r_{+}}, \qquad \theta = \arcsin\frac{c\,\tau}{d} \]
In code: simulate band-limited noise from a source at 30° reaching two microphones 0.2 m apart, sampled at 48 kHz, with independent noise at each microphone; estimate the delay from the cross-correlation peak with parabolic refinement at three signal-to-noise ratios, and convert it to an angle.
:::

Predict before running: the true delay is about 14 samples. How accurately can the angle be estimated at a signal-to-noise ratio of 0 dB?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal

fs, c, d = 48_000, 343.0, 0.2
theta = math.radians(30)
tau = d * math.sin(theta) / c
true_lag = tau * fs
N = 4800
rng = np.random.default_rng(1)
src = signal.sosfilt(signal.butter(4, [300, 6000], btype="bandpass", fs=fs, output="sos"), rng.normal(size=N + 2000))[1000:1000 + N]
freqs = np.fft.rfftfreq(N, 1 / fs)
delayed = np.fft.irfft(np.fft.rfft(src) * np.exp(-2j * np.pi * freqs * tau), N)

def delay_estimate(x, y):
    r = signal.correlate(y, x, mode="full")
    lags = signal.correlation_lags(len(y), len(x), mode="full")
    i = int(np.argmax(r))
    a, b, cc = r[i - 1], r[i], r[i + 1]
    return lags[i] + 0.5 * (a - cc) / (a - 2 * b + cc), lags[i]

print(f"true delay {tau * 1e6:.1f} microseconds = {true_lag:.3f} samples")
rows = []
for snr_db in (20, 10, 0):
    sig_rms = src.std()
    noise_rms = sig_rms / 10**(snr_db / 20)
    x1 = src + noise_rms * rng.normal(size=N)
    x2 = delayed + noise_rms * rng.normal(size=N)
    est, whole = delay_estimate(x1, x2)
    ang = math.degrees(math.asin(np.clip(est / fs * c / d, -1, 1)))
    rows.append({"SNR (dB)": snr_db, "peak lag (samples)": int(whole), "refined lag": round(est, 3),
                 "lag error": round(est - true_lag, 3), "angle estimate (deg)": round(ang, 2)})
print(pd.DataFrame(rows).to_string(index=False))
print(f"one sample of delay corresponds to {math.degrees(math.asin(c / fs / d)):.2f} degrees near broadside")
```

```output
true delay 291.5 microseconds = 13.994 samples
 SNR (dB)  peak lag (samples)  refined lag  lag error  angle estimate (deg)
       20                  14       13.995      0.001                 30.00
       10                  14       13.997      0.003                 30.01
        0                  14       14.059      0.065                 30.15
one sample of delay corresponds to 2.05 degrees near broadside
```

The cross-correlation peak lands on lag 14, the nearest whole sample to the true 13.99, and the parabolic refinement brings the estimate within a few thousandths of a sample at 20 dB and 10 dB. Even at 0 dB, where noise is as strong as the signal at each microphone, the error stays at a small fraction of a sample, because the correlation adds up 4,800 products and the noise in them averages away. One sample of delay corresponds to about 2° of angle for these microphones, so the direction comes out within a fraction of a degree of 30°. Conference phones, hearing aids and gunshot locators work this way, usually with more microphones and with weighting that sharpens the correlation peak in echoing rooms.

::: challenge The delay from a cross-correlation [easy]
Write `xcorr_delay(x, y)` returning the whole-number lag k at which Σₙ x[n]y[n + k] is largest, so that a positive answer means y is a delayed copy of x. Use np.correlate(y, x, mode="full"), whose entry j corresponds to lag j − (len(x) − 1).
```python starter
def xcorr_delay(x, y):
    r = np.correlate(y, x, mode="full")
    return (len(x) - 1) - int(np.argmax(r))
```
```python solution
def xcorr_delay(x, y):
    r = np.correlate(y, x, mode="full")
    return int(np.argmax(r)) - (len(x) - 1)
```
```python test
_s = np.random.default_rng(51).normal(size=500)
_y = np.concatenate([np.zeros(7), _s])[:500]
assert xcorr_delay(_s, _y) == 7, "y is x delayed by 7 samples."
assert xcorr_delay(_y, _s) == -7, "Swapping the roles gives -7."
"SUCCESS: You measured a delay."
```
Hint: Entry j of the full correlation corresponds to lag j − (len(x) − 1); the sign must come out positive when y lags behind x.
:::

## 2. Matched filters and chirps

To detect a known pulse shape p in noise, correlate the received signal with p itself. This is the **matched filter**, and among all linear filters it gives the largest possible ratio of peak signal to noise. That ratio depends only on the pulse's energy, not on its shape. Shape matters for something else: the width of the correlation peak, the pulse's autocorrelation, decides how close together two echoes can be and still be told apart.

A plain tone burst lasting T has an autocorrelation shaped like a triangle of total width 2T, so echoes closer than about T merge. A **chirp**, whose frequency sweeps across a band B during the same time T, has the same energy but an autocorrelation peak only about 1/B wide. Radar and sonar use chirps for this reason: **pulse compression** gives the energy of a long pulse with the resolution of a short one. Bats and dolphins discovered the same trick.

::: math
\[ \text{matched filter output } y[k] = \sum_n s[n + k]\,p[n], \qquad \frac{\text{peak}^2}{\text{noise power}} = \frac{E_p}{\sigma^2}, \qquad \text{peak width} \approx \begin{cases} T & \text{tone burst} \\ 1/B & \text{chirp} \end{cases} \]
In code: make a 10 ms tone burst at 3 kHz and a 10 ms chirp from 1 to 5 kHz with equal energy; measure the width of each autocorrelation's main lobe; then hide two echoes of each, 1 ms apart, in strong noise and count how many peaks the matched filter output shows.
:::

Predict before running: echoes 1 ms apart, pulses 10 ms long. Which pulse will separate them?

```python type
fs2 = 48_000
Tp = 0.010
tp = np.arange(int(Tp * fs2)) / fs2
burst = np.sin(2 * np.pi * 3000 * tp)
chirp = signal.chirp(tp, 1000, Tp, 5000)
burst /= np.linalg.norm(burst); chirp /= np.linalg.norm(chirp)

def main_lobe_ms(p):
    ac = np.abs(signal.correlate(p, p, mode="full"))
    env = np.abs(signal.hilbert(signal.correlate(p, p, mode="full")))
    half = env >= 0.5 * env.max()
    return half.sum() / fs2 * 1000

rng = np.random.default_rng(4)
rows = []
for name, p in (("tone burst 3 kHz", burst), ("chirp 1-5 kHz", chirp)):
    rx = np.zeros(int(0.06 * fs2))
    for t_echo, amp in ((0.020, 1.0), (0.021, 0.8)):
        i0 = int(t_echo * fs2)
        rx[i0:i0 + p.size] += amp * p
    rx += 0.05 * rng.normal(size=rx.size)
    mf = signal.correlate(rx, p, mode="valid")
    env = np.abs(signal.hilbert(mf))
    peaks, _ = signal.find_peaks(env, height=0.4 * env.max(), distance=int(0.0003 * fs2))
    rows.append({"pulse": name, "energy": round(np.sum(p**2), 3), "autocorrelation width at half height (ms)": round(main_lobe_ms(p), 3),
                 "per-sample SNR of the echo (dB)": round(20 * math.log10(np.abs(p).max() / 0.05), 1),
                 "matched-filter peaks found": len(peaks), "at (ms)": list(np.round(peaks / fs2 * 1000, 2)),
                 "echoes at 20 and 21 ms located": sum(any(abs(pk / fs2 * 1000 - te) < 0.1 for pk in peaks) for te in (20.0, 21.0))})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
           pulse  energy  autocorrelation width at half height (ms)  per-sample SNR of the echo (dB)  matched-filter peaks found                     at (ms)  echoes at 20 and 21 ms located
tone burst 3 kHz     1.0                                     10.021                              2.2                           4 [14.6, 19.98, 20.29, 20.79]                               1
   chirp 1-5 kHz     1.0                                      0.312                              2.2                           2                [20.0, 21.0]                               2
```

Both pulses have the same energy, and in the received signal each echo's peak is only about 2 dB above the noise's RMS, invisible by eye. The matched filter concentrates the pulse's energy into one output value and digs the echoes out. The difference is resolution. The tone burst's autocorrelation is about 10 ms wide at half height, the length of the pulse, so the two echoes 1 ms apart merge into one broad hump; the peak finder returns a jumble of four maxima on it, one near the first echo and the rest in between or from noise, and the second echo cannot be located. The chirp's autocorrelation is only about 0.3 ms wide, roughly 1/B for its 4 kHz sweep, so the matched filter shows exactly two peaks, at 20.0 and 21.0 ms. A radar with a chirp of bandwidth 100 MHz resolves targets 1.5 m apart, whatever the pulse's length, while sending the long pulse that its range requires.

## 3. Autocorrelation and the power spectrum

The **autocorrelation** of a signal with itself, r[k] = (1/N)Σₙ x[n]x[n + k], measures how much the signal at one moment predicts the signal k samples later. The **Wiener–Khinchin theorem** says that the autocorrelation and the power spectrum are a Fourier transform pair. For a finite record the exact version is simple: the DFT of the autocorrelation, computed with enough zero-padding to avoid wrap-around, equals the **periodogram** |X_k|²/N. So the autocorrelation can be computed with two FFTs in O(N log N) operations instead of the N² of the direct sum.

A standard model of a signal with memory is the **AR(1) process** x[n] = ρx[n − 1] + e[n], with white noise e and |ρ| < 1. Each value keeps a fraction ρ of the previous one. Its autocorrelation decays geometrically, r[k] = σ_x²ρ^|k| with σ_x² = σ_e²/(1 − ρ²).

::: math
\[ r[k] = \frac1N\sum_n x[n]x[n+k] \;\longleftrightarrow\; \frac{|X(f)|^2}{N}, \qquad \text{AR(1): } r[k] = \frac{\sigma_e^2}{1 - \rho^2}\,\rho^{|k|} \]
In code: generate an AR(1) series with ρ = 0.8; compute its autocorrelation directly and with zero-padded FFTs, and compare; compare its first few values with σ_x²ρ^k; and show the error when the FFT is not padded.
:::

Predict before running: without padding, will the FFT autocorrelation be slightly off or badly off at large lags?

```python type
rho, Nr = 0.8, 4096
e = np.random.default_rng(7).normal(size=Nr + 500)
x = signal.lfilter([1.0], [1.0, -rho], e)[500:]
x = x - x.mean()
direct = np.correlate(x, x, mode="full")[Nr - 1:] / Nr
X = np.fft.rfft(x, 2 * Nr)
via_fft = np.fft.irfft(np.abs(X)**2, 2 * Nr)[:Nr] / Nr
no_pad = np.fft.irfft(np.abs(np.fft.rfft(x))**2, Nr) / Nr
print(f"direct vs padded FFT: max difference {np.max(np.abs(direct - via_fft)):.1e}")
print(f"direct vs unpadded FFT: difference at lag 1 {abs(direct[1] - no_pad[1]):.1e}, at lag {Nr // 2}: {abs(direct[Nr // 2] - no_pad[Nr // 2]):.2f} "
      f"(the true value there is {direct[Nr // 2]:.3f})")
var_theory = 1 / (1 - rho**2)
print("lag:              ", list(range(6)))
print("sample r[k]:      ", np.round(direct[:6], 3))
print("theory s^2 rho^k: ", np.round(var_theory * rho**np.arange(6), 3))
```

```output
direct vs padded FFT: max difference 5.3e-15
direct vs unpadded FFT: difference at lag 1 1.7e-03, at lag 2048: 0.03 (the true value there is -0.034)
lag:               [0, 1, 2, 3, 4, 5]
sample r[k]:       [2.902 2.35  1.899 1.529 1.228 0.99 ]
theory s^2 rho^k:  [2.778 2.222 1.778 1.422 1.138 0.91 ]
```

The padded FFT reproduces the direct autocorrelation to rounding level, so the fast route loses nothing. Without padding the FFT computes a circular autocorrelation: each lag k also picks up the products that wrap round from the end of the record to its start, and at lag N/2 the error, 0.03, is as large as the true value, −0.034, itself. The sample autocorrelation of the AR(1) series follows the theory σ_x²ρ^k closely: 2.90 at lag 0 against a theoretical 2.78, then each value about 0.8 times the last, with small deviations from the finite record. The next lesson builds on the theorem to estimate power spectra from noisy data.

::: challenge Fast autocorrelation [medium]
Write `autocorr_fft(x)` returning the biased autocorrelation r[k] = (1/N)Σₙ x[n]x[n + k] for k = 0, …, N − 1 of a 1D array (do not subtract the mean), computed with FFTs padded to length 2N.
```python starter
def autocorr_fft(x):
    N = len(x)
    X = np.fft.rfft(x)
    return np.fft.irfft(np.abs(X)**2, N)[:N] / N
```
```python solution
def autocorr_fft(x):
    N = len(x)
    X = np.fft.rfft(x, 2 * N)
    return np.fft.irfft(np.abs(X)**2, 2 * N)[:N] / N
```
```python test
_x = np.random.default_rng(61).normal(size=300) + 0.5
assert np.allclose(autocorr_fft(_x), np.correlate(_x, _x, mode="full")[299:] / 300), "Must equal the direct sum divided by N."
assert abs(autocorr_fft(np.ones(10))[9] - 0.1) < 1e-12, "For ten ones, lag 9 has one product: 1/10."
"SUCCESS: You computed an autocorrelation with the FFT."
```
Hint: Without padding the products wrap round; with rfft(x, 2N) and irfft(..., 2N) the extra zeros absorb them.
:::

## 4. How many independent samples?

The standard error of a mean, σ/√n, assumes n independent observations. Successive readings of a temperature sensor, daily stock returns' volatility or a simulation's output are rarely independent: each resembles the one before. Positive autocorrelation means each new reading carries less new information, and the mean of n correlated readings is far less certain than σ/√n suggests. For an AR(1) process with lag-one correlation ρ, the mean behaves like the mean of about **n_eff = n(1 − ρ)/(1 + ρ)** independent values. With ρ = 0.9 that is about one in twenty: a thousand readings are worth about fifty. Ignoring this is one of the commonest ways to claim more certainty than the data allow, in climate trends, in A/B tests run on time series and in Monte Carlo simulations.

::: math
\[ \operatorname{Var}(\bar x) \approx \frac{\sigma_x^2}{n}\cdot\frac{1 + \rho}{1 - \rho}, \qquad n_{\text{eff}} = n\,\frac{1 - \rho}{1 + \rho} \]
In code: simulate 2,000 AR(1) series of length 1,000 with ρ = 0.9; compare the actual spread of their means with the naive standard error σ_x/√n and with the corrected one σ_x/√n_eff; and estimate ρ and n_eff from a single series, as an analyst with one data set would.
:::

Predict before running: how many times larger is the real spread of the mean than the naive standard error suggests?

```python type
rho4, n4, reps = 0.9, 1000, 2000
rng = np.random.default_rng(11)
E = rng.normal(size=(reps, n4 + 300))
series = signal.lfilter([1.0], [1.0, -rho4], E, axis=1)[:, 300:]
sigma_x = 1 / math.sqrt(1 - rho4**2)
means = series.mean(axis=1)
n_eff = n4 * (1 - rho4) / (1 + rho4)
print(f"actual spread of the means over {reps} series: {means.std():.4f}")
print(f"naive standard error sigma/sqrt(n): {sigma_x / math.sqrt(n4):.4f}  (ratio {means.std() / (sigma_x / math.sqrt(n4)):.2f})")
print(f"corrected sigma/sqrt(n_eff) with n_eff = {n_eff:.1f}: {sigma_x / math.sqrt(n_eff):.4f}")
one = series[0] - series[0].mean()
r1 = np.sum(one[:-1] * one[1:]) / np.sum(one**2)
print(f"from a single series: estimated rho {r1:.3f}, n_eff {n4 * (1 - r1) / (1 + r1):.1f}")
naive_ci_covers = np.mean(np.abs(means) < 1.96 * series.std(axis=1) / math.sqrt(n4))
print(f"share of series whose naive 95% interval contains the true mean 0: {naive_ci_covers:.1%}")
```

```output
actual spread of the means over 2000 series: 0.3134
naive standard error sigma/sqrt(n): 0.0725  (ratio 4.32)
corrected sigma/sqrt(n_eff) with n_eff = 52.6: 0.3162
from a single series: estimated rho 0.893, n_eff 56.7
share of series whose naive 95% interval contains the true mean 0: 33.6%
```

The real spread of the means is 4.3 times the naive standard error, close to √((1 + ρ)/(1 − ρ)) = √19 ≈ 4.36, and the corrected standard error with n_eff ≈ 53 matches the simulation. A single series estimates ρ close to 0.9 and an effective size in the fifties, so the correction is available to an analyst with only one record. The consequence of ignoring it is stark: the naive 95% confidence interval contains the true mean only about a third of the time. Correlated data need the effective sample size, or methods built for time series such as block bootstrapping.

## 5. Correlation that means nothing

The correlation coefficient of two series measures how closely they move together, and for independent white noise a sample of 200 points rarely gives a coefficient beyond ±0.15. For series that wander, the picture changes completely. Two independent **random walks**, each the running sum of its own coin flips, have strong autocorrelation, and their sample correlation is often large, positive or negative, purely by chance: both drift for long stretches, and two drifts over the same period look related. This is **spurious correlation**, documented by Yule in 1926 as "nonsense correlations", and it explains a good share of the striking correlations between unrelated trending quantities that circulate online. The standard cure is to correlate the **changes** rather than the levels: differencing a random walk gives back its independent steps.

::: math
\[ r = \frac{\sum (x_i - \bar x)(y_i - \bar y)}{\sqrt{\sum (x_i - \bar x)^2\sum (y_i - \bar y)^2}}, \qquad \text{white noise: } \operatorname{sd}(r) \approx \frac{1}{\sqrt n}, \qquad \text{random walks: } r \text{ spread over most of } (-1, 1) \]
In code: for 2,000 pairs of independent series of length 200, compute the correlation coefficient for white noise, for random walks, and for the differences of the random walks; report the share of pairs with |r| > 0.5 and the middle 95% range of r.
:::

Predict before running: for independent random walks, what share of pairs will show |r| > 0.5?

```python type
rng = np.random.default_rng(13)
pairs, n5 = 2000, 200
def corr_rows(a, b):
    a = a - a.mean(axis=1, keepdims=True); b = b - b.mean(axis=1, keepdims=True)
    return np.sum(a * b, axis=1) / np.sqrt(np.sum(a**2, axis=1) * np.sum(b**2, axis=1))
wa, wb = rng.normal(size=(pairs, n5)), rng.normal(size=(pairs, n5))
ra, rb = np.cumsum(wa, axis=1), np.cumsum(wb, axis=1)
rows = []
for name, r in (("white noise", corr_rows(wa, wb)), ("random walks", corr_rows(ra, rb)), ("differences of the walks", corr_rows(np.diff(ra, axis=1), np.diff(rb, axis=1)))):
    lo, hi = np.percentile(r, [2.5, 97.5])
    rows.append({"series": name, "share with |r| > 0.5": f"{np.mean(np.abs(r) > 0.5):.1%}", "middle 95% of r": f"{lo:+.2f} to {hi:+.2f}"})
print(pd.DataFrame(rows).to_string(index=False))
fig, ax = plt.subplots(figsize=(8, 3))
k = int(np.argmax(np.abs(corr_rows(ra, rb))))
ax.plot(ra[k], label="walk A"); ax.plot(rb[k], label="walk B")
ax.set_title(f"two independent random walks with r = {corr_rows(ra[k:k + 1], rb[k:k + 1])[0]:+.2f}"); ax.legend(); plt.show()
```

```output
                  series share with |r| > 0.5 middle 95% of r
             white noise                 0.0%  -0.13 to +0.13
            random walks                42.5%  -0.83 to +0.85
differences of the walks                 0.0%  -0.14 to +0.13
```

For white noise, no pair out of 2,000 reaches |r| > 0.5, and the middle 95% of coefficients lies within ±0.13, close to ±2/√200 ≈ ±0.14. For random walks, over 40% of the pairs exceed |r| > 0.5, and the middle 95% spans nearly the whole range, from −0.83 to +0.85, although every pair is independent by construction. The plotted pair, the most extreme of the 2,000, moves together so convincingly that it would pass for a real relationship. Differencing removes the illusion completely: the changes of the walks are white noise again, and their correlations fall back to the narrow white-noise range. Before believing a correlation between two series, check whether each is autocorrelated, and correlate their changes.

## Reference: cross-correlation and autocorrelation

- r_xy[k] = Σx[n]y[n + k]; the peak gives the delay; refine with a parabola; direction θ = arcsin(cτ/d).
- Matched filter: correlate with the known pulse; SNR depends on energy only; resolution is the autocorrelation width (T for a tone burst, about 1/B for a chirp).
- Wiener–Khinchin: autocorrelation ↔ power spectrum; compute with FFTs padded to 2N; AR(1): r[k] = σ_x²ρ^|k|.
- Effective sample size n_eff = n(1 − ρ)/(1 + ρ); naive standard errors understate uncertainty for correlated data.
- Spurious correlation: independent random walks often give |r| > 0.5; correlate differences instead.

As a transfer task, record or simulate a clap reaching three microphones placed in a triangle, estimate the two independent delays by cross-correlation, and locate the clap in the plane. Then download or simulate a year of daily temperatures, estimate the lag-one autocorrelation of the departures from the seasonal average, and compute the effective sample size for the annual mean departure. The next lesson studies signals that are random throughout: noise and power spectral density.
