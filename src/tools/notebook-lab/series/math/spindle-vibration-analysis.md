# Analysing spindle vibration

The spindle of a milling machine turns a cutter thousands of times a minute while each tooth bites into metal. An accelerometer on the spindle housing hears all of it: the teeth striking the work, a cutter that runs slightly off-centre, a bearing whose race has begun to crack, and sometimes **chatter**, a self-excited vibration that ruins the surface finish and can break the tool. Machine shops monitor spindles so that problems are caught before they scrap parts or wreck a spindle that costs as much as a car. This lesson is a case study that brings together the signal-processing tools of the previous lessons, applied the way condition-monitoring engineers apply them.

It identifies the tooth-passing frequency and the runout sidebands in a cutting signal; follows the vibration through a spindle run-up with order tracking, which resamples by shaft angle instead of time; finds a bearing defect that is invisible in the ordinary spectrum with envelope analysis; detects chatter from the vibration that is not synchronised with the teeth; and trends vibration severity against standard alarm zones. All signals are synthesised from simple physical models, so every answer can be checked.

Prerequisites: [seeing frequencies](#/notebook-lab?lesson=math-seeing-frequencies), [digital filters](#/notebook-lab?lesson=math-filters), [windowing and spectral leakage](#/notebook-lab?lesson=math-windowing-and-leakage) and [noise and power spectral density](#/notebook-lab?lesson=math-noise-and-power-spectra). Run the demos in order: the first one imports the libraries the rest use.

## 1. Tooth passing and runout

A cutter with z teeth turning at N revolutions per minute strikes the work f_tp = zN/60 times a second, the **tooth-passing frequency**. Each strike is a short force pulse, so the cutting force is a periodic pulse train, and its spectrum, by the Fourier series lesson, has lines at f_tp and its multiples. If every tooth cut identically, those would be the only lines. But a real cutter runs slightly off-centre, its **runout**, so one tooth cuts a thicker chip than the others. The force pattern then repeats once per revolution rather than once per tooth, and lines appear at every multiple of the spindle frequency f_s = N/60, the **orders**, between the tooth-passing harmonics. The size of those in-between lines measures the runout.

::: math
\[ f_s = \frac{N}{60}, \qquad f_{tp} = z f_s, \qquad \text{equal teeth: lines at } k f_{tp}; \qquad \text{runout: lines at every } k f_s \]
In code: synthesise one second of cutting vibration at 20 kHz for a 4-flute cutter at 12,000 rpm, with tooth force pulses of amplitudes 1.0, 0.9, 1.15 and 0.95 (runout) and some noise; find the largest spectral peaks, label each by its order, and compare the strength of the tooth-passing lines with the in-between orders, for this cutter and for one with equal teeth.
:::

Predict before running: at 12,000 rpm with 4 flutes, where is the tooth-passing frequency, and which orders will carry the most energy?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal

fs = 20_000
t = np.arange(0, 1.0, 1 / fs)
rpm, flutes = 12_000, 4
f_spin = rpm / 60
f_tp = flutes * f_spin

def cutting_signal(amps, noise=0.05, seed=1):
    phase = (t * f_tp) % 1.0
    tooth = (np.floor(t * f_tp).astype(int)) % flutes
    pulse = np.where(phase < 0.3, np.sin(np.pi * phase / 0.3), 0.0)
    return np.asarray(amps)[tooth] * pulse + noise * np.random.default_rng(seed).normal(size=t.size)

def amp_spectrum(x):
    w = np.hanning(len(x))
    return np.fft.rfftfreq(len(x), 1 / fs), 2 * np.abs(np.fft.rfft(x * w)) / (len(x) * w.mean())

print(f"spindle frequency {f_spin:.0f} Hz, tooth-passing frequency {f_tp:.0f} Hz")
for label, amps in (("cutter with runout", [1.0, 0.9, 1.15, 0.95]), ("cutter with equal teeth", [1.0, 1.0, 1.0, 1.0])):
    f, A = amp_spectrum(cutting_signal(amps))
    orders = np.arange(1, 25)
    line = np.array([A[np.argmin(np.abs(f - k * f_spin))] for k in orders])
    tp_mask = orders % flutes == 0
    top = np.argsort(line)[::-1][:6]
    print(f"\n{label}: largest lines (order, Hz, amplitude):", [(int(orders[i]), int(orders[i] * f_spin), round(float(line[i]), 3)) for i in top])
    print(f"  mean amplitude at tooth-passing harmonics {line[tp_mask].mean():.3f}; at the other orders {line[~tp_mask].mean():.4f}")
```

```output
spindle frequency 200 Hz, tooth-passing frequency 800 Hz

cutter with runout: largest lines (order, Hz, amplitude): [(4, 800, 0.351), (8, 1600, 0.269), (12, 2400, 0.163), (16, 3200, 0.066), (2, 400, 0.028), (24, 4800, 0.026)]
  mean amplitude at tooth-passing harmonics 0.147; at the other orders 0.0093

cutter with equal teeth: largest lines (order, Hz, amplitude): [(4, 800, 0.351), (8, 1600, 0.269), (12, 2400, 0.163), (16, 3200, 0.066), (24, 4800, 0.026), (20, 4000, 0.005)]
  mean amplitude at tooth-passing harmonics 0.147; at the other orders 0.0009
```

The tooth-passing frequency is 800 Hz, order 4, and the largest lines in both spectra sit at orders 4, 8, 12 and so on, the harmonics of the tooth strikes. With equal teeth, the other orders carry nothing but noise, a few thousandths. With runout, lines appear at the in-between orders too, order 2 the strongest at 0.028, under a tenth of the first tooth-passing line, and on average ten times the noise level of the equal-teeth cutter. Their size grows with the difference between the teeth, so tracking them over time shows whether a tool is seated badly or a holder is worn. Reading a cutting spectrum starts here: find f_tp, then look between its harmonics.

::: challenge The ball-pass frequency of a bearing [easy]
A rolling bearing with n balls of diameter d on a pitch circle of diameter D, contact angle φ, turning at r revolutions per minute, produces impacts at the ball-pass frequency of the outer race, BPFO = (n/2)·(r/60)·(1 − (d/D)cos φ). Write `bpfo(rpm, n_balls, ball_d, pitch_d, contact_deg)` returning it in hertz.
```python starter
def bpfo(rpm, n_balls, ball_d, pitch_d, contact_deg):
    return n_balls / 2 * rpm * (1 - ball_d / pitch_d * math.cos(math.radians(contact_deg)))
```
```python solution
def bpfo(rpm, n_balls, ball_d, pitch_d, contact_deg):
    return n_balls / 2 * (rpm / 60) * (1 - ball_d / pitch_d * math.cos(math.radians(contact_deg)))
```
```python test
assert abs(bpfo(1800, 9, 7.94, 39.04, 0) - 107.54) < 0.02, "A 6205 bearing at 1,800 rpm: about 107.5 Hz."
assert abs(bpfo(6000, 12, 10.0, 50.0, 15) / (6000 / 60) - 6 * (1 - 0.2 * math.cos(math.radians(15)))) < 1e-9, "As a multiple of the shaft frequency."
"SUCCESS: You computed a bearing defect frequency."
```
Hint: The formula needs the shaft frequency in revolutions per second, rpm/60, and the contact angle in radians for math.cos.
:::

## 2. Order tracking through a run-up

When the spindle speeds up, every order sweeps upwards in frequency with it, while the machine's structural resonances stay where they are. A spectrum of the whole run-up smears each order over the range it swept, so neither its frequency nor its size can be read. A **spectrogram**, a sequence of short spectra, shows orders as rising lines and resonances as horizontal ones. **Order tracking** goes further: compute the shaft angle at every sample from the speed (in practice from a once-per-revolution tachometer pulse), and resample the signal at equal steps of angle instead of time. In angle, an order is a fixed number of cycles per revolution, so its smear disappears and the order spectrum shows sharp lines, while resonances, fixed in time, smear instead.

::: math
\[ \theta(t) = 2\pi\int_0^t f_s(u)\,du, \qquad x(\theta_j), \;\; \theta_j = j\,\Delta\theta \;\;(\text{resample by angle}), \qquad \text{order } k \leftrightarrow k \text{ cycles per revolution} \]
In code: synthesise a 4-second run-up from 3,000 to 12,000 rpm with order-1 and order-4 vibration plus a structural resonance at 1,500 Hz excited by noise; compare the ordinary spectrum of the whole record with the order spectrum after resampling at 64 points per revolution; and plot the spectrogram.
:::

Predict before running: in the ordinary spectrum, will the order-4 component show as a sharp peak?

```python type
T_run = 4.0
tr = np.arange(0, T_run, 1 / fs)
f_shaft = (3000 + (12000 - 3000) * tr / T_run) / 60
theta = 2 * np.pi * np.cumsum(f_shaft) / fs
rng = np.random.default_rng(2)
res_sos = signal.butter(2, [1450, 1550], btype="bandpass", fs=fs, output="sos")
x_run = (0.5 * np.sin(theta) + 1.0 * np.sin(4 * theta + 0.3)
         + 3.0 * signal.sosfilt(res_sos, rng.normal(size=tr.size)) + 0.1 * rng.normal(size=tr.size))

f_all, A_all = amp_spectrum(x_run)
print(f"ordinary spectrum of the run-up: tallest value {A_all.max():.3f} at {f_all[np.argmax(A_all)]:.0f} Hz; "
      f"order 4 is smeared over {4 * 50:.0f}-{4 * 200:.0f} Hz, where the largest value is only {A_all[(f_all > 200) & (f_all < 800)].max():.3f}")

per_rev = 64
revs = int(theta[-1] / (2 * np.pi))
theta_grid = np.arange(revs * per_rev) * 2 * np.pi / per_rev
x_angle = np.interp(theta_grid, theta, x_run)
w = np.hanning(x_angle.size)
O = 2 * np.abs(np.fft.rfft(x_angle * w)) / (x_angle.size * w.mean())
orders_axis = np.fft.rfftfreq(x_angle.size, 1 / per_rev)
for k in (1, 4):
    i = np.argmin(np.abs(orders_axis - k))
    print(f"order spectrum: order {k} amplitude {O[i - 2:i + 3].max():.3f} (put in: {0.5 if k == 1 else 1.0})")
print(f"order spectrum resolution: {orders_axis[1]:.4f} orders, from {revs} revolutions")

fS, tS, Sxx = signal.spectrogram(x_run, fs, nperseg=1024, noverlap=768)
plt.figure(figsize=(8, 3.5))
plt.pcolormesh(tS, fS, 10 * np.log10(Sxx + 1e-12), shading="auto", cmap="viridis")
plt.ylim(0, 2000); plt.xlabel("time (s)"); plt.ylabel("frequency (Hz)"); plt.title("run-up spectrogram: rising orders, fixed resonance")
plt.show()
```

```output
ordinary spectrum of the run-up: tallest value 0.058 at 1501 Hz; order 4 is smeared over 200-800 Hz, where the largest value is only 0.042
order spectrum: order 1 amplitude 0.499 (put in: 0.5)
order spectrum: order 4 amplitude 0.997 (put in: 1.0)
order spectrum resolution: 0.0020 orders, from 499 revolutions
```

In the ordinary spectrum the order-4 component, which swept from 200 to 800 Hz, is spread so thin that its largest value is a small fraction of its true amplitude of 1, and the tallest feature is the resonance near 1,500 Hz. After resampling by angle the picture inverts: the order spectrum shows order 1 and order 4 as sharp lines with close to their true amplitudes, 0.5 and 1.0, at a resolution of a few hundredths of an order, while the resonance, which is not tied to the shaft, smears into a broad low hump. The spectrogram shows both views at once: two rising lines for the orders and a horizontal band at 1,500 Hz for the resonance. Where a rising order crosses the resonance, the machine shakes hardest, which is how engineers find the speeds to avoid.

## 3. Finding a bearing defect: envelope analysis

A crack in a bearing's outer race is struck by every ball that rolls over it, producing a sharp impact at the ball-pass frequency, about 3.6 times the shaft speed for a common bearing. Each impact is far too brief and too weak to show at that frequency in the spectrum. Instead it rings the bearing housing's high-frequency resonance, a few kilohertz, for a moment, so the spectrum shows only a broad hump at the resonance, which says nothing about the cause. **Envelope analysis** recovers the rhythm. Band-pass filter around the resonance, take the **envelope**, the size of the analytic signal from the Hilbert transform, which traces the rise and decay of each ringing burst, and compute the spectrum of the envelope. The bursts repeat at the defect frequency, so the envelope spectrum shows a line at BPFO and its harmonics.

::: math
\[ \text{BPFO} = \frac{n}{2}f_r\Big(1 - \frac{d}{D}\cos\varphi\Big), \qquad e(t) = \big|x_{\text{bp}}(t) + i\,\mathcal H\{x_{\text{bp}}\}(t)\big|, \qquad \text{envelope spectrum} = |\mathcal F\{e - \bar e\}| \]
In code: synthesise 2 s of vibration from a 6205 bearing on a shaft at 1,800 rpm with an outer-race defect: impacts at BPFO with 1% timing jitter, each ringing a 3 kHz resonance, plus strong shaft vibration at 1× and 2× and broadband noise; compare the largest peaks of the raw spectrum with those of the envelope spectrum after band-passing 2–4 kHz.
:::

Predict before running: will the raw spectrum show anything at 107.5 Hz?

```python type
fr = 1800 / 60
n_b, d_b, D_b = 9, 7.94, 39.04
f_def = n_b / 2 * fr * (1 - d_b / D_b)
print(f"shaft {fr:.0f} Hz, BPFO {f_def:.2f} Hz = {f_def / fr:.3f} x shaft speed")
tb = np.arange(0, 2.0, 1 / fs)
rng = np.random.default_rng(3)
impacts = np.zeros(tb.size)
t_imp = 0.01
while t_imp < 2.0:
    impacts[int(t_imp * fs)] += 1.0
    t_imp += (1 / f_def) * (1 + 0.01 * rng.normal())
ring = np.exp(-np.arange(400) / fs * 800) * np.sin(2 * np.pi * 3000 * np.arange(400) / fs)
x_b = (np.convolve(impacts, ring)[: tb.size] * 0.8 + 1.0 * np.sin(2 * np.pi * fr * tb) + 0.4 * np.sin(2 * np.pi * 2 * fr * tb + 1)
       + 0.3 * rng.normal(size=tb.size))

def top_peaks(f, A, fmax, count=5, min_hz=5):
    sel = (f > min_hz) & (f < fmax)
    idx, _ = signal.find_peaks(A[sel], distance=5)
    best = idx[np.argsort(A[sel][idx])[::-1][:count]]
    return [(round(float(f[sel][i]), 1), round(float(A[sel][i]), 3)) for i in sorted(best, key=lambda i: -A[sel][i])]

f_raw, A_raw = amp_spectrum(x_b)
print("raw spectrum, largest peaks below 500 Hz (Hz, amplitude):", top_peaks(f_raw, A_raw, 500))
print(f"raw spectrum at BPFO: {A_raw[np.argmin(np.abs(f_raw - f_def))]:.4f}; largest value between 2 and 4 kHz: {A_raw[(f_raw > 2000) & (f_raw < 4000)].max():.3f}")
bp = signal.butter(4, [2000, 4000], btype="bandpass", fs=fs, output="sos")
env = np.abs(signal.hilbert(signal.sosfiltfilt(bp, x_b)))
f_env, A_env = amp_spectrum(env - env.mean())
peaks = top_peaks(f_env, A_env, 500)
print("envelope spectrum, largest peaks below 500 Hz (Hz, amplitude):", peaks)
print("as multiples of BPFO:", [round(float(p[0] / f_def), 2) for p in peaks])
```

```output
shaft 30 Hz, BPFO 107.54 Hz = 3.585 x shaft speed
raw spectrum, largest peaks below 500 Hz (Hz, amplitude): [(30.0, 0.998), (60.0, 0.405), (322.5, 0.018), (18.5, 0.01), (442.0, 0.009)]
raw spectrum at BPFO: 0.0082; largest value between 2 and 4 kHz: 0.026
envelope spectrum, largest peaks below 500 Hz (Hz, amplitude): [(107.5, 0.106), (215.0, 0.077), (322.5, 0.054), (430.0, 0.037), (319.0, 0.01)]
as multiples of BPFO: [1.0, 2.0, 3.0, 4.0, 2.97]
```

The raw spectrum below 500 Hz is dominated by the shaft lines at 30 and 60 Hz, and at the defect frequency itself there is essentially nothing, only a faint line at its third harmonic, 322.5 Hz, barely above the noise: the impacts' energy sits up at the 3 kHz resonance, where the spectrum shows only an anonymous hump. The envelope spectrum tells the story at once: its peaks fall at 107.5 Hz and its multiples, 1, 2, 3 and 4 times BPFO, which by the bearing's geometry can only be an outer-race defect. The shaft lines are gone, because the band-pass filter removed them before the envelope was taken. Envelope analysis detects bearing damage months before it can be heard or felt, which is why it is built into every vibration analyser used for predictive maintenance.

::: challenge An envelope spectrum [medium]
Write `envelope_spectrum(x, fs, band)` returning (f, A): band-pass x between band[0] and band[1] Hz with a fourth-order Butterworth filter applied forwards and backwards (signal.butter with output="sos", then signal.sosfiltfilt), take the size of the analytic signal (np.abs(signal.hilbert(...))), subtract its mean, and return np.fft.rfftfreq(N, 1/fs) and the amplitude spectrum 2|rfft(e)|/N.
```python starter
def envelope_spectrum(x, fs, band):
    N = len(x)
    return np.fft.rfftfreq(N, 1 / fs), 2 * np.abs(np.fft.rfft(x)) / N
```
```python solution
def envelope_spectrum(x, fs, band):
    N = len(x)
    sos = signal.butter(4, band, btype="bandpass", fs=fs, output="sos")
    e = np.abs(signal.hilbert(signal.sosfiltfilt(sos, x)))
    e = e - e.mean()
    return np.fft.rfftfreq(N, 1 / fs), 2 * np.abs(np.fft.rfft(e)) / N
```
```python test
_fs = 10_000
_t = np.arange(0, 1, 1 / _fs)
_x = (1 + 0.5 * np.cos(2 * np.pi * 87 * _t)) * np.sin(2 * np.pi * 2500 * _t) + 0.8 * np.sin(2 * np.pi * 40 * _t)
_f, _A = envelope_spectrum(_x, _fs, (2000, 3000))
_k = np.argmax(_A[5:]) + 5
assert abs(_f[_k] - 87) < 1.5, "The envelope of a 2.5 kHz carrier modulated at 87 Hz peaks at 87 Hz."
assert abs(_A[_k] - 0.5) < 0.05, "The modulation depth is 0.5."
"SUCCESS: You computed an envelope spectrum."
```
Hint: The plain spectrum shows the carrier and the 40 Hz line; band-pass first, so that only the carrier and its sidebands remain, then take the Hilbert envelope.
:::

## 4. Detecting chatter

Chatter is a self-excited vibration: a wavy surface left by one tooth changes the chip thickness for the next, which feeds energy into a structural mode of the tool or spindle. Its frequency is near that mode, not at a multiple of the tooth-passing frequency, so it is **asynchronous** with the rotation. Two indicators exploit this. In the spectrum, remove the lines at multiples of the spindle frequency, which forced, healthy cutting produces, and measure how much energy is left. In time, sample the vibration once per tooth period, always at the same point of the tooth's cycle, a stroboscope locked to the spindle: stable cutting repeats every tooth, so these samples hardly change, while chatter, out of step with the teeth, makes them scatter. That once-per-tooth sampling is a **Poincaré section**, the tool of the phase-space lesson.

::: math
\[ R = \frac{\text{energy away from } k f_s}{\text{total energy}}, \qquad y_j = x\Big(t_0 + \frac{j}{f_{tp}}\Big), \qquad \text{stable: } y_j \approx \text{const}; \quad \text{chatter: } y_j \text{ scatter} \]
In code: add an asynchronous chatter vibration at 1,130 Hz of amplitude 0, 0.1 and 0.5 to the cutting signal of section 1; compute the share of energy away from the spindle orders, and the spread of the once-per-tooth samples relative to the signal's overall spread.
:::

Predict before running: chatter at amplitude 0.1 is small compared with tooth pulses of size 1. Will either indicator notice it?

```python type
base = cutting_signal([1.0, 0.9, 1.15, 0.95], noise=0.02, seed=4)
rows = []
for chat in (0.0, 0.1, 0.5):
    x_c = base + chat * np.sin(2 * np.pi * 1130 * t + 0.7)
    f_c, P = np.fft.rfftfreq(t.size, 1 / fs), np.abs(np.fft.rfft(x_c - x_c.mean()))**2
    sync = np.zeros_like(P, dtype=bool)
    for k in range(1, int(fs / 2 / f_spin) + 1):
        sync |= np.abs(f_c - k * f_spin) <= 2
    R = P[~sync].sum() / P.sum()
    strobe_t = 0.1 / f_tp + np.arange(int(t[-1] * f_tp) - 1) / f_tp
    y = np.interp(strobe_t, t, x_c)
    y_same_tooth = y[::flutes]
    rows.append({"chatter amplitude": chat, "energy away from spindle orders": f"{R:.2%}",
                 "once-per-revolution spread / signal spread": round(y_same_tooth.std() / x_c.std(), 3)})
print(pd.DataFrame(rows).to_string(index=False))
f_c, A_c = amp_spectrum(base + 0.5 * np.sin(2 * np.pi * 1130 * t + 0.7))
print("severe chatter: strongest line not at a spindle order:",
      max(((round(float(f_c[i]), 1), round(float(A_c[i]), 3)) for i in range(len(f_c)) if 500 < f_c[i] < 3000 and min(abs(f_c[i] - k * f_spin) for k in range(1, 16)) > 5), key=lambda p: p[1]))
```

```output
 chatter amplitude energy away from spindle orders  once-per-revolution spread / signal spread
               0.0                           0.34%                                       0.041
               0.1                           4.48%                                       0.204
               0.5                          52.14%                                       0.710
severe chatter: strongest line not at a spindle order: (1130.0, 0.5)
```

Without chatter, nearly all the energy sits at the spindle orders and the share left over is only the small noise floor; the once-per-revolution samples, taken at the same point of the same tooth each revolution, barely change, a spread of a few per cent of the signal's. Chatter of amplitude 0.1, invisible to the eye in the time trace, already raises both indicators clearly: the asynchronous share of energy jumps, and the stroboscopic samples scatter several times more. At amplitude 0.5 both indicators are unmistakable, and the strongest line away from the spindle orders sits at 1,130 Hz, the chatter frequency, which points to the structural mode involved. A machine controller that watches these indicators can change the spindle speed within a fraction of a second, moving the tooth-passing frequency to a stable speed before the surface is damaged.

## 5. Trending vibration severity

Day-to-day condition monitoring uses a simpler number: the RMS **vibration velocity** over 10 to 1,000 Hz, which international standards (ISO 10816 and its successor ISO 20816) map to severity zones. For small machines, roughly: below 0.71 mm/s is new-machine condition (zone A), up to 1.8 mm/s is acceptable for long-term running (B), up to 4.5 mm/s is tolerable only for a limited period (C), and above that vibration can cause damage (D). Accelerometers measure acceleration, so the velocity comes from integrating, which in frequency is division by 2πif: each component's velocity amplitude is its acceleration amplitude divided by 2πf. Integrating in frequency avoids the drift that integrating noisy samples in time produces. Measuring weekly and plotting the trend shows when a developing fault will cross an alarm level.

::: math
\[ V(f) = \frac{A(f)}{2\pi i f}, \qquad v_{\text{rms}}^2 = \sum_{10 \le f_k \le 1000} \frac{|V_k|^2}{2}\;\;(\text{one-sided amplitudes}), \qquad \text{zones: } 0.71,\; 1.8,\; 4.5 \text{ mm/s} \]
In code: simulate 26 weekly acceleration measurements of a spindle running at 1,800 rpm, healthy at first, with an imbalance that starts growing in week 12; compute each week's RMS velocity in the 10–1,000 Hz band by dividing the spectrum by 2πf, assign the severity zone, and report the weeks at which each zone boundary is first crossed.
:::

Predict before running: an imbalance shows at 1× the shaft speed, 30 Hz. Will a growing 30 Hz acceleration count heavily or lightly in velocity, compared with the same acceleration at 600 Hz?

```python type
fr5 = 1800 / 60
t5 = np.arange(0, 2.0, 1 / fs)
rng = np.random.default_rng(5)
def velocity_rms_mm_s(acc):
    Af = np.fft.rfft(acc) * 2 / len(acc)
    f = np.fft.rfftfreq(len(acc), 1 / fs)
    band = (f >= 10) & (f <= 1000)
    V = Af[band] / (2j * np.pi * f[band])
    return math.sqrt(np.sum(np.abs(V)**2) / 2) * 1000

zones = [(0.71, "A"), (1.8, "B"), (4.5, "C"), (np.inf, "D")]
rows, first_cross = [], {}
for week in range(1, 27):
    imbalance = 0.015 if week < 12 else 0.015 * math.exp(0.22 * (week - 12))
    acc = (imbalance * 9.81 * np.sin(2 * np.pi * fr5 * t5) + 0.3 * np.sin(2 * np.pi * 600 * t5)
           + 0.2 * rng.normal(size=t5.size))
    v = velocity_rms_mm_s(acc)
    zone = next(z for lim, z in zones if v < lim)
    first_cross.setdefault(zone, week)
    rows.append({"week": week, "1x acceleration (m/s^2)": round(imbalance * 9.81, 2), "velocity RMS (mm/s)": round(v, 2), "zone": zone})
print(pd.DataFrame(rows).iloc[[0, 10, 12, 14, 16, 18, 20, 22, 25]].to_string(index=False))
print("first week in each zone:", first_cross)
print(f"velocity from 0.3 m/s^2 at 600 Hz alone: {0.3 / (2 * math.pi * 600) / math.sqrt(2) * 1000:.3f} mm/s; "
      f"from the same acceleration at 30 Hz: {0.3 / (2 * math.pi * 30) / math.sqrt(2) * 1000:.2f} mm/s")
weeks = [r["week"] for r in rows]; vels = [r["velocity RMS (mm/s)"] for r in rows]
plt.figure(figsize=(8, 3)); plt.semilogy(weeks, vels, "o-")
for lim, z in zones[:3]:
    plt.axhline(lim, ls="--", lw=0.8, color="gray"); plt.text(1, lim * 1.05, f"top of zone {z}", fontsize=8)
plt.xlabel("week"); plt.ylabel("velocity RMS (mm/s)"); plt.title("spindle vibration trend"); plt.show()
```

```output
 week  1x acceleration (m/s^2)  velocity RMS (mm/s) zone
    1                     0.15                 0.57    A
   11                     0.15                 0.56    A
   13                     0.18                 0.70    A
   15                     0.28                 1.07    B
   17                     0.44                 1.67    B
   19                     0.69                 2.58    C
   21                     1.07                 4.01    C
   23                     1.65                 6.21    D
   26                     3.20                12.01    D
first week in each zone: {'A': 1, 'B': 14, 'C': 18, 'D': 22}
velocity from 0.3 m/s^2 at 600 Hz alone: 0.056 mm/s; from the same acceleration at 30 Hz: 1.13 mm/s
```

For eleven weeks the velocity sits steadily in zone A. Once the imbalance starts to grow, the trend climbs exponentially, entering zone B in week 14, C in week 18 and D in week 22, four weeks apart, and the plot on a logarithmic scale is a straight line that can be extended to predict when the alarm level will be reached, which is how maintenance is scheduled before failure. Velocity weights low frequencies heavily: the same 0.3 m/s² of acceleration gives twenty times more velocity at 30 Hz than at 600 Hz, so the 600 Hz component, which looks large in an acceleration spectrum, hardly affects the severity number, while the growing 1× imbalance dominates it. That is deliberate: velocity tracks the energy of the motion, which is what damages machines at running speed, while acceleration and envelope analysis are better for the high-frequency signs of bearing and gear wear.

## Reference: analysing spindle vibration

- f_s = N/60, tooth passing f_tp = z·f_s; lines between tooth-passing harmonics measure runout.
- Order tracking: shaft angle θ(t) = 2π∫f_s dt; resample at equal angle steps; orders become sharp, resonances smear. Spectrograms show orders rising and resonances flat.
- Bearing defects: BPFO = (n/2)f_r(1 − (d/D)cos φ); envelope analysis: band-pass around a resonance, Hilbert envelope, spectrum.
- Chatter: asynchronous energy away from k·f_s; once-per-revolution (Poincaré) samples scatter.
- Severity: RMS velocity 10–1,000 Hz, V = A/(2πif); zones about 0.71 / 1.8 / 4.5 mm/s for small machines; trend weekly.

As a transfer task, record vibration from a household machine such as a washing machine on its spin cycle or a desk fan, using a phone accelerometer app, and identify the shaft frequency and its orders; then compute the RMS velocity and place it in a severity zone. Next, add a second bearing defect, on the inner race, to the section 3 simulation, compute its ball-pass frequency BPFI = (n/2)f_r(1 + (d/D)cos φ), and check that the envelope spectrum separates the two faults. The next lesson begins the study of systems that correct themselves: feedback and control.
