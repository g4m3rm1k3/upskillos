# Periodic signals

A heartbeat, the hum of mains power, a vowel sung at one pitch, the vibration of a spinning shaft and the brightness of a dimmed LED all repeat themselves. A signal x(t) is **periodic** with period T if x(t + T) = x(t) for every t; the smallest such T is the **fundamental period**, and its reciprocal f₀ = 1/T is the **fundamental frequency**. Periodic signals are where signal processing begins: Fourier series, the subject of the next lesson, will write every reasonable periodic signal as a sum of sinusoids whose frequencies are whole multiples of f₀.

Earlier lessons studied single sinusoids, their amplitude, phase and RMS value, and built a square wave from sines. This lesson is about periodicity itself. It asks when a sum of periodic signals is periodic at all; computes averages, RMS values and crest factors for the standard waveforms and for pulse-width modulation; measures the period of a noisy signal whose fundamental is missing entirely; builds periodic signals by repeating a single pulse; and explains why a wheel filmed at 24 frames per second can appear to stand still or turn backwards.

Prerequisites: [waves: amplitude, frequency and phase](#/notebook-lab?lesson=math-waves-amplitude-frequency-phase), [trigonometric identities](#/notebook-lab?lesson=math-trig-identities) and [building signals from sines](#/notebook-lab?lesson=math-building-signals-from-sines). Run the demos in order: the first one imports the libraries the rest use.

## 1. When is a sum periodic?

If x has period T₁ and y has period T₂, then x + y repeats once both have completed whole numbers of cycles: at a time T with T = mT₁ = nT₂ for whole numbers m and n. That is possible exactly when T₁/T₂ = n/m is a **rational number**, and the fundamental period of the sum is then the least common multiple of T₁ and T₂. In frequencies, the fundamental frequency of the sum is the greatest common divisor of the two frequencies: 3 Hz and 4.5 Hz have greatest common divisor 1.5 Hz, so their sum repeats every 2/3 s.

If the ratio is irrational, as for frequencies 1 and √2, the sum never repeats exactly. It is called **quasi-periodic**. It does come close to repeating whenever a shift τ makes both τ and τ√2 nearly whole numbers, and the best such shifts come from the continued-fraction approximations of √2: 7/5, 17/12, 41/29, 99/70, …

::: math
\[ \frac{f_1}{f_2} = \frac{p}{q} \text{ in lowest terms} \;\Rightarrow\; f_0 = \frac{f_1}{p} = \frac{f_2}{q}, \quad T_0 = \frac{1}{f_0}, \qquad \text{repeat error}(\tau) = \max_t |x(t + \tau) - x(t)| \]
In code: compute the fundamental frequency of sums of two sinusoids with rational frequency ratios using fractions, and verify numerically that each sum repeats after T₀ but not before; then measure the repeat error of cos 2πt + cos 2π√2 t for whole-number shifts τ up to 200 and list each shift that comes closer to repeating than every earlier one.
:::

Predict before running: which shifts τ will set the records for cos 2πt + cos 2π√2 t?

```python type
import math
from fractions import Fraction
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal

def fundamental(f1, f2):
    f1, f2 = Fraction(f1), Fraction(f2)
    num = math.gcd(f1.numerator * f2.denominator, f2.numerator * f1.denominator)
    return Fraction(num, f1.denominator * f2.denominator)

t = np.linspace(0, 1, 2001)
rows = []
for f1, f2 in [("3", "4.5"), ("50", "60"), ("440", "660"), ("1/3", "1/4")]:
    f0 = fundamental(Fraction(f1), Fraction(f2))
    T0 = 1 / f0
    x = lambda s: np.sin(2 * np.pi * float(Fraction(f1)) * s) + 0.7 * np.sin(2 * np.pi * float(Fraction(f2)) * s + 1.0)
    s = t * float(T0)
    err_full = np.max(np.abs(x(s + float(T0)) - x(s)))
    err_half = np.max(np.abs(x(s + float(T0) / 2) - x(s)))
    rows.append({"f1 (Hz)": f1, "f2 (Hz)": f2, "f0 (Hz)": str(f0), "T0 (s)": str(T0),
                 "repeat error at T0": f"{err_full:.1e}", "at T0/2": f"{err_half:.2f}"})
print(pd.DataFrame(rows).to_string(index=False))

grid = np.linspace(0, 1, 4001)
x_quasi = lambda s: np.cos(2 * np.pi * s) + np.cos(2 * np.pi * math.sqrt(2) * s)
best = np.inf
print("\nrecord near-repeats of cos 2 pi t + cos 2 pi sqrt(2) t:")
for tau in range(1, 201):
    err = np.max(np.abs(x_quasi(grid + tau) - x_quasi(grid)))
    if err < best:
        best = err
        print(f"  tau = {tau:3d}: tau * sqrt(2) = {tau * math.sqrt(2):8.3f}, repeat error {err:.4f}")
```

```output
f1 (Hz) f2 (Hz) f0 (Hz) T0 (s) repeat error at T0 at T0/2
      3     4.5     3/2    2/3            1.1e-14    1.40
     50      60      10   1/10            1.5e-14    2.00
    440     660     220  1/220            1.1e-14    1.40
    1/3     1/4    1/12     12            1.2e-14    1.40

record near-repeats of cos 2 pi t + cos 2 pi sqrt(2) t:
  tau =   1: tau * sqrt(2) =    1.414, repeat error 1.9278
  tau =   2: tau * sqrt(2) =    2.828, repeat error 1.0266
  tau =   5: tau * sqrt(2) =    7.071, repeat error 0.4428
  tau =  12: tau * sqrt(2) =   16.971, repeat error 0.1847
  tau =  29: tau * sqrt(2) =   41.012, repeat error 0.0766
  tau =  70: tau * sqrt(2) =   98.995, repeat error 0.0317
  tau = 169: tau * sqrt(2) =  239.002, repeat error 0.0131
```

The fractions give exact fundamental frequencies: 3 Hz and 4.5 Hz combine into a signal with fundamental 3/2 Hz and period 2/3 s, the 50 Hz and 60 Hz grid frequencies into 10 Hz, and the musical fifth 440 and 660 Hz into 220 Hz, an octave below the lower note. In each case the numerical repeat error at T₀ is at rounding level, while half a period later the signal is still far from where it started, so T₀ really is the smallest period. The quasi-periodic sum behaves differently: its repeat error never reaches zero, but it sets new records exactly at the denominators of the continued-fraction approximations of √2, at τ = 1, 2, 5, 12, 29, 70 and 169, where τ√2 is closest to a whole number. Each record is about 2.4 times smaller than the last, the ratio 1 + √2 that governs those approximations. In a measured signal, which is only known to finite accuracy and for finite time, the distinction between periodic and quasi-periodic depends on how long you listen.

::: challenge The fundamental frequency of a sum [easy]
Write `fundamental_frequency(f1, f2)` taking two positive Fractions and returning, as a Fraction, the fundamental frequency of sin(2πf₁t) + sin(2πf₂t): the largest frequency of which both are whole multiples.
```python starter
def fundamental_frequency(f1, f2):
    return min(f1, f2)
```
```python solution
def fundamental_frequency(f1, f2):
    num = math.gcd(f1.numerator * f2.denominator, f2.numerator * f1.denominator)
    return Fraction(num, f1.denominator * f2.denominator)
```
```python test
assert fundamental_frequency(Fraction(3), Fraction(9, 2)) == Fraction(3, 2), "3 Hz and 4.5 Hz: 1.5 Hz."
assert fundamental_frequency(Fraction(50), Fraction(60)) == 10, "50 Hz and 60 Hz: 10 Hz."
assert fundamental_frequency(Fraction(1, 3), Fraction(1, 4)) == Fraction(1, 12), "Periods 3 s and 4 s repeat together every 12 s."
assert fundamental_frequency(Fraction(7), Fraction(14)) == 7, "If one frequency is a multiple of the other, the lower one is the fundamental."
"SUCCESS: You found the fundamental frequency."
```
Hint: Put both fractions over the common denominator b·d; then the answer is the greatest common divisor of the two numerators, over b·d.
:::

## 2. Averages over a period

Because a periodic signal repeats, its long-run averages are its averages over one period, and those averages are what instruments, power bills and components respond to. The **mean**, or DC value, is what a slow meter or a capacitor sees. The **RMS** value is the square root of the mean square, which sets the power delivered to a resistor. The **crest factor**, peak divided by RMS, says how peaky the signal is: it decides the headroom an amplifier or an analogue-to-digital converter needs.

The mean square splits into two parts: the square of the mean plus the mean square of what remains after subtracting the mean. So RMS² = DC² + AC RMS², which is why a multimeter set to AC reads less than one set to true RMS on a signal with an offset. For a pulse train that is on (value A) for a fraction D of each period, the **duty cycle**, the mean is DA and the RMS is A√D. **Pulse-width modulation** (PWM) dims LEDs and drives motors this way: switching fast between full voltage and zero, with the average set by the duty cycle.

::: math
\[ \bar x = \frac{1}{T}\int_0^T x\,dt, \quad x_{\text{rms}} = \sqrt{\frac{1}{T}\int_0^T x^2\,dt}, \quad x_{\text{rms}}^2 = \bar x^2 + (x - \bar x)_{\text{rms}}^2, \quad \text{pulse: } \bar x = DA,\; x_{\text{rms}} = A\sqrt D \]
In code: sample one period of a square wave, triangle, sawtooth, full-wave rectified sine and 10% pulse train finely; compute the mean, RMS, AC RMS and crest factor and compare with the exact formulas; then compute the average and RMS current of an LED driven by PWM at several duty cycles.
:::

Predict before running: a triangle wave and a sawtooth wave of the same peak look very different. Which has the larger RMS value?

```python type
n = 100_000
tt = (np.arange(n) + 0.5) / n
waves = {
    "sine": (np.sin(2 * np.pi * tt), 1 / math.sqrt(2)),
    "square": (signal.square(2 * np.pi * tt), 1.0),
    "triangle": (signal.sawtooth(2 * np.pi * tt, 0.5), 1 / math.sqrt(3)),
    "sawtooth": (signal.sawtooth(2 * np.pi * tt), 1 / math.sqrt(3)),
    "rectified sine": (np.abs(np.sin(2 * np.pi * tt)), 1 / math.sqrt(2)),
    "pulse, D = 0.1": ((tt < 0.1).astype(float), math.sqrt(0.1)),
}
rows = []
for name, (x, rms_exact) in waves.items():
    mean = x.mean(); rms = math.sqrt(np.mean(x**2)); ac = math.sqrt(np.mean((x - mean)**2))
    rows.append({"waveform": name, "mean": round(mean, 4), "RMS": round(rms, 4), "exact RMS": round(rms_exact, 4),
                 "AC RMS": round(ac, 4), "check DC^2 + AC^2": round(math.sqrt(mean**2 + ac**2), 4),
                 "crest factor": round(np.max(np.abs(x)) / rms, 3)})
print(pd.DataFrame(rows).to_string(index=False))

I_on = 0.020
print("\nLED driven by PWM at 20 mA when on:")
for D in (0.05, 0.25, 0.5, 1.0):
    pwm = (tt < D).astype(float) * I_on
    print(f"  duty {D:4.2f}: average current {pwm.mean() * 1000:5.2f} mA, RMS current {math.sqrt(np.mean(pwm**2)) * 1000:5.2f} mA")
```

```output
      waveform    mean    RMS  exact RMS  AC RMS  check DC^2 + AC^2  crest factor
          sine  0.0000 0.7071     0.7071  0.7071             0.7071         1.414
        square  0.0000 1.0000     1.0000  1.0000             1.0000         1.000
      triangle -0.0000 0.5774     0.5774  0.5774             0.5774         1.732
      sawtooth  0.0000 0.5774     0.5774  0.5774             0.5774         1.732
rectified sine  0.6366 0.7071     0.7071  0.3078             0.7071         1.414
pulse, D = 0.1  0.1000 0.3162     0.3162  0.3000             0.3162         3.162

LED driven by PWM at 20 mA when on:
  duty 0.05: average current  1.00 mA, RMS current  4.47 mA
  duty 0.25: average current  5.00 mA, RMS current 10.00 mA
  duty 0.50: average current 10.00 mA, RMS current 14.14 mA
  duty 1.00: average current 20.00 mA, RMS current 20.00 mA
```

Every computed RMS agrees with its exact value to four decimals, and the check column confirms that DC² + AC² reproduces the RMS value every time. The triangle and the sawtooth have the same RMS, 1/√3 ≈ 0.577: both spend equal time at every level between −1 and 1, and the RMS depends only on how much time a signal spends at each value, not on the order in which it visits them. The same argument explains why the rectified sine has the RMS of the sine itself, 0.707, although its mean is 2/π ≈ 0.637 instead of 0. The pulse train is the peakiest, with crest factor √10 ≈ 3.16, against 1 for the square wave. For the LED, the average current is exactly the duty cycle times 20 mA, which sets the brightness the eye perceives, while the RMS current, which sets resistive heating, falls only as the square root: at 5% duty the LED gets 1 mA on average but 4.5 mA RMS.

## 3. Finding the period in noisy data

Measured signals are noisy and rarely sinusoidal, so their period has to be estimated. Counting **zero crossings** works for clean sine-like signals, but a signal with several harmonics can cross zero several times per period, and noise adds spurious crossings. The **autocorrelation** is more robust: r(τ) is the average of x(t)x(t + τ), the similarity of the signal with a copy of itself shifted by τ. It is largest at τ = 0 and peaks again at every whole multiple of the period, because there the shifted copy lines up with the original; noise, which does not repeat, averages out.

A striking test is the **missing fundamental**. Add the 2nd, 3rd and 4th harmonics of 110 Hz, that is 220, 330 and 440 Hz, with no 110 Hz component at all. The sum still repeats every 1/110 s, since 110 Hz is the greatest common divisor of the three frequencies. Listeners hear a pitch of 110 Hz, the note that is not there, and the autocorrelation finds it too. Pitch detectors in tuners and speech codecs work on this principle.

::: math
\[ r(\tau) = \frac{1}{N}\sum_n x[n]\,x[n + \tau], \qquad r(\tau) \text{ peaks at } \tau = T_0, 2T_0, \dots, \qquad \hat T_0 = \frac{\tau_{\text{peak}}}{f_s} \]
In code: build 0.2 s of the missing-fundamental signal sampled at 8,000 Hz with added noise; estimate its period by counting upward zero crossings and by the autocorrelation peak (with parabolic interpolation between samples), and compare with the true period of 9.0909 ms.
:::

Predict before running: there is no 110 Hz component at all. What period will each method report?

```python type
fs = 8000
time = np.arange(0, 0.2, 1 / fs)
rng = np.random.default_rng(7)
clean = (np.sin(2 * np.pi * 220 * time) + 0.8 * np.sin(2 * np.pi * 330 * time + 0.5)
         + 0.6 * np.sin(2 * np.pi * 440 * time + 1.3))
noisy = clean + 0.5 * rng.normal(size=time.size)

def zero_crossing_period(x, fs):
    ups = np.sum((x[:-1] < 0) & (x[1:] >= 0))
    return (len(x) / fs) / ups

def autocorr_period_estimate(x, fs, min_lag, max_lag):
    x = x - x.mean()
    r = np.correlate(x, x, mode="full")[len(x) - 1:]
    k = min_lag + int(np.argmax(r[min_lag:max_lag]))
    a, b, c = r[k - 1], r[k], r[k + 1]
    shift = 0.5 * (a - c) / (a - 2 * b + c)
    return (k + shift) / fs, r

print(f"true period: {1000 / 110:.4f} ms")
for name, x in (("clean", clean), ("noisy", noisy)):
    T_zc = zero_crossing_period(x, fs)
    T_ac, r = autocorr_period_estimate(x, fs, 20, 200)
    print(f"{name:5s}: zero crossings give {T_zc * 1000:7.4f} ms ({1 / T_zc:6.1f} Hz); "
          f"autocorrelation gives {T_ac * 1000:7.4f} ms ({1 / T_ac:6.1f} Hz)")

lags = np.arange(300) / fs * 1000
fig, ax = plt.subplots(2, 1, figsize=(8, 5))
ax[0].plot(time[:240] * 1000, noisy[:240], lw=0.8); ax[0].set_xlabel("t (ms)"); ax[0].set_title("noisy signal with harmonics 2, 3, 4 of 110 Hz")
ax[1].plot(lags, r[:300] / r[0]); ax[1].axvline(1000 / 110, color="C3", ls="--"); ax[1].set_xlabel("lag (ms)"); ax[1].set_title("autocorrelation")
plt.tight_layout(); plt.show()
```

```output
true period: 9.0909 ms
clean: zero crossings give  4.5455 ms ( 220.0 Hz); autocorrelation gives  9.0903 ms ( 110.0 Hz)
noisy: zero crossings give  1.1561 ms ( 865.0 Hz); autocorrelation gives  9.0676 ms ( 110.3 Hz)
```

The true period is 9.0909 ms, the period of a 110 Hz tone that is not in the signal. On the clean signal the autocorrelation finds it to within a small fraction of a sample, while counting zero crossings reports 4.55 ms, the period of the 220 Hz harmonic, because the sum of three harmonics crosses zero upwards more than once per period. Noise makes zero crossings useless: random wiggles near zero add many extra crossings, and the estimate jumps to a meaningless 865 Hz. The autocorrelation is almost unaffected, because the noise is not repeated at a lag of one period and so averages away in the sum. The plot shows the peak at 9.09 ms clearly, with smaller peaks at the lags where only some of the harmonics line up.

::: challenge Autocorrelation period estimate [medium]
Write `autocorr_period(x, fs, min_lag, max_lag)` returning the period in seconds: subtract the mean, compute the autocorrelation r for non-negative lags, take the lag of the largest r with min_lag ≤ lag < max_lag, and divide by fs (no interpolation needed).
```python starter
def autocorr_period(x, fs, min_lag, max_lag):
    x = x - np.mean(x)
    r = np.correlate(x, x, mode="full")[len(x) - 1:]
    return int(np.argmax(r)) / fs
```
```python solution
def autocorr_period(x, fs, min_lag, max_lag):
    x = x - np.mean(x)
    r = np.correlate(x, x, mode="full")[len(x) - 1:]
    return (min_lag + int(np.argmax(r[min_lag:max_lag]))) / fs
```
```python test
_fs = 1000
_t = np.arange(0, 1, 1 / _fs)
_x = signal.square(2 * np.pi * 40 * _t) + 0.3 * np.random.default_rng(3).normal(size=_t.size)
assert abs(autocorr_period(_x, _fs, 5, 50) - 0.025) < 1.5e-3, "A noisy 40 Hz square wave has period 25 ms."
_y = np.sin(2 * np.pi * 150 * _t) + np.sin(2 * np.pi * 200 * _t) + 0.2 * np.random.default_rng(4).normal(size=_t.size)
assert abs(autocorr_period(_y, _fs, 5, 50) - 0.020) < 1.5e-3, "150 Hz plus 200 Hz repeats at 50 Hz, every 20 ms."
"SUCCESS: You measured a period by autocorrelation."
```
Hint: The largest autocorrelation is always at lag 0; search only from min_lag up to max_lag, and remember to add min_lag back to the position you find.
:::

## 4. Building a periodic signal from one pulse

Any function p can be turned into a periodic signal by **periodisation**: add up copies of it shifted by every whole multiple of T. A heartbeat recording is roughly one beat's shape repeated; a radar or ultrasound pulse train is one pulse repeated; a periodic signal on a computer is one period stored and replayed. If the pulse is narrow compared with T, the copies stay separate. If it is wide, neighbouring copies overlap and add, and the result is smoother and less peaky.

Whatever the overlap, one property is exact: the integral of the periodic signal over one period equals the integral of the single pulse over all time, because each part of the pulse lands in exactly one period. So the mean of the periodic signal is the pulse's area divided by T. This simple fact is the first step towards the **Poisson summation formula**, which links a periodised pulse to samples of its Fourier transform, a link the coming lessons on sampling will use.

::: math
\[ x(t) = \sum_{k=-\infty}^{\infty} p(t - kT), \qquad \frac{1}{T}\int_0^T x\,dt = \frac{1}{T}\int_{-\infty}^{\infty} p\,dt, \qquad p(t) = e^{-t^2/(2\sigma^2)} \Rightarrow \bar x = \frac{\sigma\sqrt{2\pi}}{T} \]
In code: periodise a Gaussian pulse of width σ = 0.05, 0.2 and 0.5 with T = 1, summing enough copies; compare the mean over a period with σ√(2π)/T, and report the maximum, the minimum and the ratio of maximum to minimum to show how overlap smooths the signal.
:::

Predict before running: for σ = 0.5, the pulses overlap heavily. Will the mean still equal σ√(2π) ≈ 1.253?

```python type
T = 1.0
tp = (np.arange(4000) + 0.5) / 4000 * T
rows = []
fig, ax = plt.subplots(figsize=(8, 3.5))
for sigma in (0.05, 0.2, 0.5):
    x = sum(np.exp(-(tp - k * T)**2 / (2 * sigma**2)) for k in range(-20, 21))
    rows.append({"sigma": sigma, "mean over a period": round(x.mean(), 6), "sigma sqrt(2 pi) / T": round(sigma * math.sqrt(2 * math.pi) / T, 6),
                 "max": round(x.max(), 4), "min": f"{x.min():.3g}", "max / min": f"{x.max() / x.min():.3g}"})
    t3 = np.concatenate([tp - T, tp, tp + T])
    ax.plot(t3, np.tile(x, 3), label=f"sigma = {sigma}")
print(pd.DataFrame(rows).to_string(index=False))
ax.set_xlabel("t"); ax.set_title("a Gaussian pulse periodised with T = 1"); ax.legend(); plt.show()
```

```output
 sigma  mean over a period  sigma sqrt(2 pi) / T    max      min max / min
  0.05            0.125331              0.125331 1.0000 3.86e-22  2.59e+21
  0.20            0.501326              0.501326 1.0000   0.0879      11.4
  0.50            1.253314              1.253314 1.2713     1.24      1.03
```

The mean over a period equals σ√(2π)/T to six decimals in all three cases, overlap or not: periodisation moves area around but never creates or destroys it. The shape tells the overlap story. With σ = 0.05 the copies are separate, the signal falls to essentially zero between pulses (the minimum is around 10⁻²²) and the peak is the pulse's own height, 1. With σ = 0.2 the tails begin to touch. With σ = 0.5 the copies overlap so much that the signal barely varies, with maximum and minimum within a few per cent of each other and both close to the mean of 1.25. A wide pulse makes a nearly constant periodic signal, and a narrow one makes a spiky one. The Fourier series lesson will turn this into a precise statement about how many harmonics each signal needs.

## 5. Sampling a periodic signal: the stroboscope

A film camera, a digital oscilloscope and a stroboscope all look at a periodic motion only at discrete instants. Suppose a wheel turns at f revolutions per second and is photographed at fs frames per second. Between frames it turns f/fs revolutions, but a picture cannot tell whole revolutions apart, so only the fractional part is visible, and the eye takes the smallest consistent motion, between −½ and ½ revolution per frame. The **apparent frequency** is therefore f minus the nearest whole multiple of fs. A wheel at 24.5 rev/s filmed at 24 fps seems to turn slowly forwards at 0.5 rev/s; at 23.5 rev/s it seems to turn slowly backwards; at exactly 24 or 48 it seems frozen.

A wheel with s identical spokes looks the same after 1/s of a turn, so its visible pattern has frequency sf, and the same folding applies to sf. Mechanics use this deliberately: a **timing light** or stroboscope flashing at the rotation rate freezes a spinning part so its position can be read. The same folding of frequencies, called **aliasing**, is the central danger in digital sampling, and a later lesson shows how to avoid it.

::: math
\[ f_{\text{apparent}} = f - f_s\,\operatorname{round}\!\left(\frac{f}{f_s}\right), \qquad |f_{\text{apparent}}| \le \frac{f_s}{2}, \qquad s \text{ spokes: apply to } s f \]
In code: for a marker on a wheel filmed at 24 fps, compute the angle in each frame, measure the apparent rotation from the wrapped angle change between frames, and compare with the formula for several speeds; then repeat for a wheel with 8 spokes, whose pattern repeats every eighth of a turn.
:::

Predict before running: a car wheel with 8 spokes turns at 9 rev/s, filmed at 24 fps. Which way does it appear to turn, and how fast?

```python type
fps = 24
frames = np.arange(48)

def apparent_from_frames(f, spokes=1):
    pattern_angle = 2 * np.pi * spokes * f * frames / fps
    step = np.angle(np.exp(1j * np.diff(pattern_angle)))
    return step.mean() / (2 * np.pi) * fps / spokes

rows = []
for f in (1.0, 11.0, 13.0, 23.5, 24.0, 24.5, 30.0, 48.0):
    formula = f - fps * round(f / fps)
    rows.append({"true rev/s": f, "apparent rev/s (frames)": round(apparent_from_frames(f), 3),
                 "formula": round(formula, 3), "looks like": "frozen" if abs(formula) < 1e-9 else ("forwards" if formula > 0 else "backwards")})
print("marker on a wheel, 24 frames per second")
print(pd.DataFrame(rows).to_string(index=False))

print("\nwheel with 8 identical spokes:")
for f in (1.0, 2.5, 3.0, 9.0, 12.0):
    sf = 8 * f
    pattern = sf - fps * round(sf / fps)
    print(f"  {f:4.1f} rev/s: spoke pattern at {sf:5.1f} Hz appears at {pattern:5.1f} Hz, "
          f"so the wheel seems to turn at {apparent_from_frames(f, 8):6.3f} rev/s")
```

```output
marker on a wheel, 24 frames per second
 true rev/s  apparent rev/s (frames)  formula looks like
        1.0                      1.0      1.0   forwards
       11.0                     11.0     11.0   forwards
       13.0                    -11.0    -11.0  backwards
       23.5                     -0.5     -0.5  backwards
       24.0                     -0.0      0.0     frozen
       24.5                      0.5      0.5   forwards
       30.0                      6.0      6.0   forwards
       48.0                     -0.0      0.0     frozen

wheel with 8 identical spokes:
   1.0 rev/s: spoke pattern at   8.0 Hz appears at   8.0 Hz, so the wheel seems to turn at  1.000 rev/s
   2.5 rev/s: spoke pattern at  20.0 Hz appears at  -4.0 Hz, so the wheel seems to turn at -0.500 rev/s
   3.0 rev/s: spoke pattern at  24.0 Hz appears at   0.0 Hz, so the wheel seems to turn at -0.000 rev/s
   9.0 rev/s: spoke pattern at  72.0 Hz appears at   0.0 Hz, so the wheel seems to turn at -0.000 rev/s
  12.0 rev/s: spoke pattern at  96.0 Hz appears at   0.0 Hz, so the wheel seems to turn at -0.000 rev/s
```

The angles measured from the frames agree exactly with the folding formula. Below 12 rev/s, half the frame rate, a marker is seen correctly. At 13 rev/s it appears to turn backwards at 11 rev/s, at 23.5 rev/s backwards at half a turn per second, at 24.5 forwards at half a turn per second, at 30 rev/s forwards at only 6, and at 24 or 48 rev/s it is frozen. Exactly half a turn per frame, as at 12 or 36 rev/s, is ambiguous, since forwards and backwards look the same, which is why the speeds in the table avoid it. Spokes make the effect appear at far lower speeds, because the pattern's frequency is eight times the rotation rate: at only 3 rev/s the 8-spoke pattern repeats 24 times a second and the wheel seems to stand still, and at 9 rev/s, a car at about 60 km/h, the pattern is at 72 Hz, three times the frame rate, so the wheel again looks frozen. At 2.5 rev/s the pattern frequency of 20 Hz folds to −4 Hz, and the wheel seems to creep backwards at half a turn per second. Sampling cannot distinguish frequencies that differ by a multiple of the sampling rate, which is why the theory of sampling, later in this series, insists on sampling more than twice as fast as the highest frequency present.

## Reference: periodic signals

- Periodic: x(t + T) = x(t); fundamental period T₀ is the smallest such T; f₀ = 1/T₀.
- A sum is periodic iff the frequency ratio is rational; f₀ = gcd of the frequencies, T₀ = lcm of the periods. Irrational ratios give quasi-periodic signals with near-repeats at continued-fraction denominators.
- Mean, RMS, crest factor over one period; RMS² = DC² + AC RMS². Triangle and sawtooth: RMS = peak/√3; pulse train: mean DA, RMS A√D.
- Period estimation: zero crossings are fragile; the autocorrelation peak is robust to noise and finds a missing fundamental.
- Periodisation Σ p(t − kT): mean = area of p / T; wide pulses give smooth signals, narrow ones spiky signals.
- Sampling at fs folds frequencies: f_apparent = f − fs·round(f/fs); s spokes multiply the pattern frequency by s.

As a transfer task, record or synthesise a sung vowel (a sum of harmonics of about 150 Hz with a few of them weak or missing), estimate its pitch by autocorrelation, and check the answer against the greatest common divisor of the harmonic frequencies you used. Then compute the mean and RMS of a half-wave rectified sine and of the mains current drawn by a phone charger, modelled as narrow pulses at each voltage peak, and find its crest factor. The next lesson writes every periodic signal as a sum of sinusoids: Fourier series.
