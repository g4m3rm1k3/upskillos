# Digital filters

A heart monitor must show the heartbeat without the 50 Hz hum from the mains and the slow drift from breathing. A phone call must keep the voice and drop the wind noise. A seismometer must separate the slow shaking of a distant earthquake from the rattle of passing traffic. Each needs a **digital filter**: a rule that computes output samples from input samples so that some frequencies pass and others are removed. The convolution lesson showed that a linear time-invariant system is a convolution with its impulse response; filter design is choosing that response so that its frequency response has the shape you want.

This lesson compares the two families of digital filters: **FIR** filters, whose impulse response is finite, and **IIR** filters, whose feedback gives them an infinitely long response from a few coefficients. It measures their frequency responses and delays; designs FIR filters from windowed sincs, connecting to the windowing lesson; compares the classical IIR designs, Butterworth, Chebyshev and elliptic, by the order each needs for one specification; shows how filters distort a pulse's shape and how zero-phase filtering avoids it; and cleans a heartbeat signal, meeting a numerical trap that catches many first attempts.

Prerequisites: [convolution](#/notebook-lab?lesson=math-convolution), [windowing and spectral leakage](#/notebook-lab?lesson=math-windowing-and-leakage), [the discrete Fourier transform](#/notebook-lab?lesson=math-the-dft) and [phasors and AC circuits](#/notebook-lab?lesson=math-phasors-and-ac-circuits). Run the demos in order: the first one imports the libraries the rest use.

## 1. FIR and IIR, gain and delay

A filter's general form is a **difference equation**: each output is a weighted sum of recent inputs and, for IIR filters, of recent outputs too. Its effect on a sinusoid e^{iωn}, of frequency ω radians per sample, is multiplication by the **frequency response** H(e^{iω}) = B(e^{iω})/A(e^{iω}), the ratio of the polynomials formed from the coefficients. The size |H| is the gain at that frequency. The phase of H says how far the sinusoid is shifted; its rate of change with frequency, the **group delay**, is how many samples a narrow band of frequencies around ω is delayed.

The moving average of L samples is the simplest FIR filter. The **exponential moving average** y[n] = αx[n] + (1 − α)y[n − 1] is the simplest IIR filter: one multiplication per sample, however long its memory. With α = 0.1 and L = 19 the two reduce white noise by the same factor, since the sum of the squared impulse response is α/(2 − α) = 1/19 for both. A symmetric FIR filter delays every frequency by the same (L − 1)/2 samples, called **linear phase**. The exponential average delays low frequencies by (1 − α)/α samples and higher frequencies by less, so it changes the shape of a signal as well as smoothing it.

::: math
\[ y[n] = \sum_{k=0}^{M} b_k x[n-k] - \sum_{k=1}^{P} a_k y[n-k], \qquad H(e^{i\omega}) = \frac{\sum_k b_k e^{-ik\omega}}{1 + \sum_k a_k e^{-ik\omega}}, \qquad \tau_g(\omega) = -\frac{d\,\arg H}{d\omega} \]
In code: compare the 19-point moving average and the exponential average with α = 0.1: their noise gain, their −3 dB frequency, their gain at a few frequencies, and their group delay at several frequencies.
:::

Predict before running: both filters delay very slow signals by 9 samples. Which still delays a faster signal by 9 samples?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal

L, alpha = 19, 0.1
filters_ = {"moving average L = 19": (np.ones(L) / L, [1.0]), "exponential alpha = 0.1": ([alpha], [1.0, -(1 - alpha)])}
w_eval = np.array([0.01, 0.05, 0.1, 0.2]) * np.pi
rows = []
for name, (b, a) in filters_.items():
    imp = signal.lfilter(b, a, np.r_[1.0, np.zeros(4999)])
    w, Hf = signal.freqz(b, a, worN=8192)
    f3 = w[np.argmax(np.abs(Hf) < 1 / math.sqrt(2))] / np.pi
    _, gd = signal.group_delay((b, a), w=w_eval)
    _, Hs = signal.freqz(b, a, worN=w_eval)
    rows.append({"filter": name, "noise gain sum h^2": round(np.sum(imp**2), 4), "-3 dB at (x pi rad/sample)": round(f3, 4),
                 **{f"gain at {v / np.pi:.2f} pi": round(abs(Hs[i]), 3) for i, v in enumerate(w_eval)},
                 **{f"delay at {v / np.pi:.2f} pi": round(gd[i], 2) for i, v in enumerate(w_eval)}})
print(pd.DataFrame(rows).T.to_string(header=False))
```

```output
filter                      moving average L = 19  exponential alpha = 0.1
noise gain sum h^2                         0.0526                   0.0526
-3 dB at (x pi rad/sample)                 0.0468                   0.0336
gain at 0.01 pi                             0.985                    0.958
gain at 0.05 pi                             0.669                    0.558
gain at 0.10 pi                             0.053                    0.319
gain at 0.20 pi                             0.053                    0.168
delay at 0.01 pi                              9.0                     8.23
delay at 0.05 pi                              9.0                     2.45
delay at 0.10 pi                              9.0                     0.47
delay at 0.20 pi                              9.0                    -0.23
```

The two filters remove white noise equally, keeping 1/19 of its power, and both pass very slow signals with a delay of 9 samples. They differ elsewhere. The moving average delays every frequency by exactly 9 samples, the centre of its symmetric window, so a signal that passes through it keeps its shape, only shifted. The exponential average's delay falls with frequency, to 2.5 samples at 0.05π and under half a sample at 0.1π, so the components of a signal are delayed by different amounts and its shape changes. Their gains differ too: the moving average falls faster at first and then has the sinc's sidelobes and zeros, letting through bands of noise at some frequencies, while the exponential average falls smoothly and slowly, never reaching zero. The IIR filter does its job with one multiplication per sample instead of 19, which is why it is everywhere in embedded systems, but it pays in phase.

::: challenge An exponential moving average [easy]
Write `ema_filter(x, alpha)` returning the array y with y[0] = αx[0] and y[n] = αx[n] + (1 − α)y[n − 1], computed with a loop.
```python starter
def ema_filter(x, alpha):
    y = np.zeros(len(x)); prev = 0.0
    for n, v in enumerate(x):
        prev = (1 - alpha) * v + alpha * prev
        y[n] = prev
    return y
```
```python solution
def ema_filter(x, alpha):
    y = np.zeros(len(x)); prev = 0.0
    for n, v in enumerate(x):
        prev = alpha * v + (1 - alpha) * prev
        y[n] = prev
    return y
```
```python test
_x = np.random.default_rng(41).normal(size=300)
assert np.allclose(ema_filter(_x, 0.2), signal.lfilter([0.2], [1.0, -0.8], _x)), "Must match lfilter with b = [alpha], a = [1, -(1 - alpha)]."
assert abs(ema_filter(np.ones(500), 0.05)[-1] - 1.0) < 1e-9, "A constant input of 1 must settle at 1."
"SUCCESS: You wrote an IIR filter."
```
Hint: The new input is weighted by α and the previous output by 1 − α; swapping them makes a filter that barely smooths at all for small α.
:::

## 2. Designing an FIR filter from a windowed sinc

The ideal low-pass filter passes every frequency below a cutoff ω_c with gain 1 and removes everything above. Its impulse response is the inverse transform of a rectangle in frequency, a sinc in time, infinitely long in both directions. A practical FIR filter keeps only N samples of it, centred, which is the same as multiplying it by a window. By the convolution theorem, the frequency response is then the ideal rectangle convolved with the window's spectrum, so every property of the window table reappears. The window's main-lobe width becomes the filter's **transition band** between pass and stop, and its sidelobes become ripple in the **stopband**. A rectangular window leaves stopband ripple near −21 dB, whatever N is (the Gibbs overshoot again); a Hamming window reaches about −53 dB; a Kaiser window can be designed for any attenuation, with N chosen from its formula.

::: math
\[ h_{\text{ideal}}[m] = \frac{\omega_c}{\pi}\operatorname{sinc}\!\Big(\frac{\omega_c m}{\pi}\Big), \qquad h[n] = h_{\text{ideal}}\Big[n - \tfrac{N-1}{2}\Big]\,w[n], \qquad N \approx \frac{A - 7.95}{2.285\,\Delta\omega} + 1 \;\;(\text{Kaiser}) \]
In code: design low-pass filters with cutoff 0.25π using rectangular, Hamming and Kaiser windows with 31, 61 and 121 taps; measure the passband ripple below 0.2π and the worst stopband gain above 0.3π; then let Kaiser's formula choose the length for 60 dB with a transition of 0.1π.
:::

Predict before running: doubling the number of taps of the rectangular-window design, will its stopband get deeper?

```python type
def response_metrics(h):
    w, Hf = signal.freqz(h, worN=16384)
    g = np.abs(Hf)
    passband = g[w <= 0.2 * np.pi]; stopband = g[w >= 0.3 * np.pi]
    return round(20 * math.log10(passband.max() / passband.min()), 3), round(20 * math.log10(stopband.max()), 1)

rows = []
for taps in (31, 61, 121):
    for wname, win in (("rectangular", "boxcar"), ("Hamming", "hamming"), ("Kaiser beta 6", ("kaiser", 6.0))):
        h = signal.firwin(taps, 0.25, window=win)
        ripple, stop = response_metrics(h)
        rows.append({"taps": taps, "window": wname, "passband ripple (dB)": ripple, "worst stopband gain (dB)": stop})
print(pd.DataFrame(rows).to_string(index=False))
numtaps, beta = signal.kaiserord(60, 0.1)
numtaps |= 1
h_k = signal.firwin(numtaps, 0.25, window=("kaiser", beta))
print(f"\nKaiser's formula for 60 dB and transition 0.1 pi: {numtaps} taps, beta {beta:.2f}; measured (ripple dB, stopband dB): {response_metrics(h_k)}")
```

```output
 taps        window  passband ripple (dB)  worst stopband gain (dB)
   31   rectangular                 1.400                     -21.4
   31       Hamming                 1.405                     -16.6
   31 Kaiser beta 6                 1.610                     -15.5
   61   rectangular                 0.618                     -25.3
   61       Hamming                 0.110                     -40.0
   61 Kaiser beta 6                 0.170                     -34.6
  121   rectangular                 0.557                     -30.4
  121       Hamming                 0.026                     -59.2
  121 Kaiser beta 6                 0.006                     -67.6

Kaiser's formula for 60 dB and transition 0.1 pi: 75 taps, beta 5.65; measured (ripple dB, stopband dB): (0.016, -60.4)
```

The rectangular window's ripple right next to the cutoff is always about −21 dB, the Gibbs overshoot of a Fourier series; more taps only squeeze the ripples closer to the cutoff, so measured from 0.3π its stopband improves slowly, reaching only −30 dB with 121 taps. The windowed designs need enough taps for their wider transition band to fit between 0.2π and 0.3π: with 31 or 61 taps the stopband edge still sits on the falling slope, but with 121 taps Hamming reaches −59 dB and the Kaiser window with β = 6 −68 dB, with passband ripple of a few thousandths of a decibel. Kaiser's formula picks the length directly from the specification: about 75 taps for 60 dB with a transition of 0.1π, and the measured stopband meets the target. The window, not the length, sets how deep the stopband can go; the length sets how quickly the filter gets there.

::: challenge A windowed-sinc low-pass filter [medium]
Write `windowed_sinc_lowpass(numtaps, cutoff)` for an odd number of taps and a cutoff given as a fraction of the Nyquist frequency (0 < cutoff < 1): take h[n] = cutoff·sinc(cutoff·(n − (N − 1)/2)), multiply by a symmetric Hamming window (np.hamming), and scale so the coefficients sum to 1.
```python starter
def windowed_sinc_lowpass(numtaps, cutoff):
    m = np.arange(numtaps) - (numtaps - 1) / 2
    h = cutoff * np.sinc(cutoff * m)
    return h / h.sum()
```
```python solution
def windowed_sinc_lowpass(numtaps, cutoff):
    m = np.arange(numtaps) - (numtaps - 1) / 2
    h = cutoff * np.sinc(cutoff * m) * np.hamming(numtaps)
    return h / h.sum()
```
```python test
assert np.allclose(windowed_sinc_lowpass(41, 0.3), signal.firwin(41, 0.3, window="hamming")), "Must match scipy's firwin with a Hamming window."
_h = windowed_sinc_lowpass(101, 0.2)
_w, _H = signal.freqz(_h, worN=4096)
assert 20 * np.log10(np.abs(_H[_w >= 0.3 * np.pi]).max()) < -45, "A Hamming design should have a stopband below -45 dB."
"SUCCESS: You designed an FIR filter."
```
Hint: Without the window the filter is a truncated sinc, whose stopband never gets below about −21 dB; multiply by np.hamming(numtaps) before normalising.
:::

## 3. IIR designs and their orders

IIR filters reach a sharp cutoff with far fewer coefficients, by placing **poles**, the roots of the denominator A, close to the unit circle in the complex plane. The classical designs come from analogue electronics and differ in where they allow ripple. **Butterworth** filters are maximally flat: no ripple anywhere, but a gentle roll-off. **Chebyshev type I** filters allow equal ripple in the passband for a steeper roll-off; **type II** puts the ripple in the stopband instead. **Elliptic** filters allow ripple in both and achieve the steepest transition possible for a given order. A filter is stable only if every pole lies strictly inside the unit circle, so that its impulse response decays.

::: math
\[ H(z) = \frac{B(z)}{A(z)}, \quad z = e^{i\omega}; \qquad \text{stable} \iff |p_k| < 1 \text{ for every pole } p_k; \qquad |H_{\text{Butterworth}}|^2 = \frac{1}{1 + (\omega/\omega_c)^{2N}} \text{ (analogue prototype)} \]
In code: for the specification "pass below 0.2π with at most 1 dB ripple, stop above 0.3π with at least 60 dB", find the minimum order of each IIR type and the number of taps of a Kaiser FIR; design each, measure whether it meets the specification, and print the largest pole radius.
:::

Predict before running: how many times more coefficients will the FIR filter need than the elliptic one?

```python type
wp, ws, gpass, gstop = 0.2, 0.3, 1, 60
designs = {
    "Butterworth": signal.buttord(wp, ws, gpass, gstop),
    "Chebyshev I": signal.cheb1ord(wp, ws, gpass, gstop),
    "Chebyshev II": signal.cheb2ord(wp, ws, gpass, gstop),
    "elliptic": signal.ellipord(wp, ws, gpass, gstop),
}
makers = {"Butterworth": lambda N, Wn: signal.butter(N, Wn, output="sos"), "Chebyshev I": lambda N, Wn: signal.cheby1(N, gpass, Wn, output="sos"),
          "Chebyshev II": lambda N, Wn: signal.cheby2(N, gstop, Wn, output="sos"), "elliptic": lambda N, Wn: signal.ellip(N, gpass, gstop, Wn, output="sos")}
rows = []
for name, (order, Wn) in designs.items():
    sos = makers[name](order, Wn)
    w, Hf = signal.sosfreqz(sos, worN=16384)
    g = 20 * np.log10(np.maximum(np.abs(Hf), 1e-300))
    _, poles, _ = signal.sos2zpk(sos)
    rows.append({"design": name, "order": order, "coefficients (b and a)": 2 * order + 1,
                 "passband loss (dB)": round(-g[w <= wp * np.pi].min(), 2), "stopband (dB)": round(g[w >= ws * np.pi].max(), 1),
                 "largest pole radius": round(np.abs(poles).max(), 4)})
ntaps, beta = signal.kaiserord(gstop, ws - wp)
ntaps |= 1
hk = signal.firwin(ntaps, (wp + ws) / 2, window=("kaiser", beta))
w, Hk = signal.freqz(hk, worN=16384)
gk = 20 * np.log10(np.abs(Hk))
rows.append({"design": "FIR, Kaiser window", "order": ntaps - 1, "coefficients (b and a)": ntaps,
             "passband loss (dB)": round(-gk[w <= wp * np.pi].min(), 2), "stopband (dB)": round(gk[w >= ws * np.pi].max(), 1), "largest pole radius": 0.0})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
            design  order  coefficients (b and a)  passband loss (dB)  stopband (dB)  largest pole radius
       Butterworth     17                      35                0.99          -60.6               0.9455
       Chebyshev I      9                      19                1.00          -67.9               0.9839
      Chebyshev II      9                      19                0.99          -60.0               0.9282
          elliptic      6                      13                1.00          -60.0               0.9762
FIR, Kaiser window     74                      75                0.01          -60.4               0.0000
```

Every design meets the specification, with at most 1 dB of passband loss and at least 60 dB in the stopband, but the costs differ enormously. Butterworth, with no ripple anywhere, needs order 17. Allowing ripple in one band halves that: Chebyshev filters of either type need order 9. The elliptic filter, with ripple in both bands, needs only order 6, 13 coefficients. The FIR filter needs about 75 taps for the same magnitude specification, five or six times more, but it has exactly linear phase and can never be unstable, since it has no feedback. The IIR filters' poles sit just inside the unit circle, at radii up to about 0.95 to 0.98; the sharper the filter, the closer they crowd to the circle, which makes IIR filters sensitive to rounding in their coefficients, as the last section shows.

## 4. Phase distortion and zero-phase filtering

The magnitude response says what fraction of each frequency survives; the phase response says how each is delayed. If different frequencies are delayed by different amounts, a pulse made of many frequencies comes out distorted, smeared and asymmetric, even if its spectrum lies entirely in the passband. That matters for heartbeat waveforms, seismic arrivals and digital communications, where the shape and timing of a pulse carry the information.

A linear-phase FIR filter delays everything equally, so the pulse is only shifted, by (N − 1)/2 samples. When the whole record is available, as in offline analysis, any filter can be made **zero-phase**: filter forwards, then filter the result backwards. The backward pass undoes the phase of the forward pass exactly, leaving no delay at all, and squares the magnitude response, doubling the attenuation in decibels.

::: math
\[ \text{forward then backward: } H_{\text{total}}(e^{i\omega}) = H(e^{i\omega})\,\overline{H(e^{i\omega})} = |H(e^{i\omega})|^2 \;\;(\text{real, zero phase}) \]
In code: filter a narrow Gaussian pulse with a fourth-order Butterworth low-pass by a single forward pass, by forward–backward filtering, and with a linear-phase FIR filter; report each output's peak position, its asymmetry about the peak, and its undershoot below zero.
:::

Predict before running: after the single forward pass, will the pulse's peak still be at sample 200?

```python type
npts = 600
k = np.arange(npts)
pulse = np.exp(-(k - 200)**2 / (2 * 4.0**2))
sos4 = signal.butter(4, 0.15, output="sos")
fir = signal.firwin(41, 0.15)
outputs = {
    "Butterworth, forward only": signal.sosfilt(sos4, pulse),
    "Butterworth, forward-backward": signal.sosfiltfilt(sos4, pulse),
    "FIR 41 taps (delay 20)": signal.lfilter(fir, [1.0], pulse),
}
rows = []
for name, y in outputs.items():
    pk = int(np.argmax(y))
    half = 25
    seg = y[pk - half:pk + half + 1]
    asym = np.max(np.abs(seg - seg[::-1])) / y[pk]
    rows.append({"filter": name, "peak at sample": pk, "peak height": round(y[pk], 4),
                 "asymmetry about peak": f"{asym:.1e}", "undershoot below zero": round(-y.min(), 4)})
print(pd.DataFrame(rows).to_string(index=False))
plt.figure(figsize=(8, 3))
plt.plot(k[150:290], pulse[150:290], "k", lw=1, label="input")
for name, y in outputs.items():
    plt.plot(k[150:290], y[150:290], lw=1, label=name)
plt.legend(fontsize=8); plt.xlabel("sample"); plt.show()
```

```output
                       filter  peak at sample  peak height asymmetry about peak  undershoot below zero
    Butterworth, forward only             206       0.9482              1.0e-01                 0.0441
Butterworth, forward-backward             200       0.9265              9.6e-16                 0.0212
       FIR 41 taps (delay 20)             220       0.9155              2.4e-16                 0.0185
```

The forward Butterworth filter delays the peak by several samples and makes the pulse lopsided, with a slow tail and an undershoot below zero after it: the higher frequencies in the pulse's edges are delayed differently from the lower ones. Forward–backward filtering puts the peak back exactly at sample 200, with the shape symmetric to rounding level, since the combined response is real and has no phase at all; the pulse is a little lower because the attenuation is doubled. The linear-phase FIR filter moves the peak by exactly its 20-sample delay and keeps the shape symmetric. For offline analysis, forward–backward filtering is the standard choice; for real time, where the future is not yet available, a linear-phase FIR filter is the way to preserve shape, at the price of a fixed delay.

## 5. Cleaning a heartbeat signal

An electrocardiogram (ECG) records the heart's electrical activity: each beat has a small P wave, a sharp QRS spike and a broader T wave. Real recordings carry two typical contaminations: **mains hum** at 50 or 60 Hz, picked up from wiring, and **baseline wander** below about 0.5 Hz, from breathing and electrode movement. A **notch filter**, a pair of zeros on the unit circle at the hum frequency with poles just inside to keep the notch narrow, removes the hum; a high-pass filter removes the wander. Both are applied forward and backward so that the beat shapes, which doctors read, are not distorted.

A numerical trap waits here. A high-order IIR filter written as one big numerator and denominator polynomial has coefficients whose roots, the poles, are extremely sensitive to rounding, especially when the cutoff is a tiny fraction of the sampling rate. The poles can be pushed outside the unit circle, and the filter explodes. Writing the filter as a cascade of **second-order sections**, each with its own small pair of poles, avoids the problem completely.

::: math
\[ H(z) = \prod_{s} \frac{b_{0s} + b_{1s}z^{-1} + b_{2s}z^{-2}}{1 + a_{1s}z^{-1} + a_{2s}z^{-2}}, \qquad \text{notch at } \omega_0: \text{ zeros } e^{\pm i\omega_0}, \text{ poles } r e^{\pm i\omega_0},\; r \lesssim 1 \]
In code: synthesise 10 s of an ECG-like signal at 500 Hz with 50 Hz hum, 0.3 Hz baseline wander and noise; remove the hum with a notch and the wander with a high-pass filter, both forward–backward, and compare the error with the clean signal; then design an eighth-order Butterworth low-pass with cutoff 0.5 Hz in polynomial form and as second-order sections, and compare the pole radii and the response to a constant input.
:::

Predict before running: the polynomial form and the sections describe the same filter mathematically. Will they behave the same?

```python type
import warnings
warnings.simplefilter("ignore", signal.BadCoefficients)
fs = 500
t = np.arange(0, 10, 1 / fs)
def beat(tc):
    return (0.12 * np.exp(-((t - tc + 0.2) / 0.025)**2) + 1.0 * np.exp(-((t - tc) / 0.008)**2)
            - 0.15 * np.exp(-((t - tc - 0.02) / 0.01)**2) + 0.3 * np.exp(-((t - tc - 0.3) / 0.05)**2))
clean = sum(beat(tc) for tc in np.arange(0.5, 10, 0.83))
rng = np.random.default_rng(23)
raw = clean + 0.3 * np.sin(2 * np.pi * 50 * t) + 0.5 * np.sin(2 * np.pi * 0.3 * t + 1) + 0.02 * rng.normal(size=t.size)
b_n, a_n = signal.iirnotch(50, 30, fs)
hp = signal.butter(2, 0.5, btype="highpass", fs=fs, output="sos")
step1 = signal.filtfilt(b_n, a_n, raw)
cleaned = signal.sosfiltfilt(hp, step1)
mid = (t > 1) & (t < 9)
err = lambda y: math.sqrt(np.mean((y[mid] - clean[mid] - np.mean(y[mid] - clean[mid]))**2))
print(f"RMS error against the clean ECG: raw {err(raw):.4f}, after notch {err(step1):.4f}, after notch and high-pass {err(cleaned):.4f}")
qrs = np.argmax(clean[mid]); print(f"QRS peak height: clean {clean[mid][qrs]:.3f}, cleaned {cleaned[mid][qrs]:.3f}")

b8, a8 = signal.butter(8, 0.5, fs=fs)
sos8 = signal.butter(8, 0.5, fs=fs, output="sos")
ones = np.ones(20_000)
print(f"\n8th-order low-pass at 0.5 Hz: largest pole radius from the polynomial {np.abs(np.roots(a8)).max():.4f}, "
      f"from the sections {np.abs(signal.sos2zpk(sos8)[1]).max():.4f}")
print(f"response to a constant 1 after 40 s: polynomial form {signal.lfilter(b8, a8, ones)[-1]:.3e}, sections {signal.sosfilt(sos8, ones)[-1]:.6f}")
fig, ax = plt.subplots(2, 1, figsize=(8, 4.5), sharex=True)
ax[0].plot(t[:1500], raw[:1500], lw=0.6); ax[0].set_title("raw: hum, wander and noise")
ax[1].plot(t[:1500], cleaned[:1500], lw=0.8, label="cleaned"); ax[1].plot(t[:1500], clean[:1500], "k--", lw=0.6, label="true")
ax[1].legend(fontsize=8); ax[1].set_xlabel("time (s)"); plt.tight_layout(); plt.show()
```

```output
RMS error against the clean ECG: raw 0.4124, after notch 0.3536, after notch and high-pass 0.0456
QRS peak height: clean 0.997, cleaned 0.876

8th-order low-pass at 0.5 Hz: largest pole radius from the polynomial 1.0161, from the sections 0.9988
response to a constant 1 after 40 s: polynomial form -5.072e+55, sections 1.000000
```

The notch removes the 50 Hz hum and the high-pass filter removes the slow wander, bringing the error against the clean ECG down from 0.41 to 0.046, about twice the level of the added noise, and every wave stays where it was, because both filters ran forwards and backwards. The QRS spike loses about 12% of its height: it lasts only a few hundredths of a second, so its spectrum reaches well past 50 Hz, and the notch takes a slice of it. Clinical ECG filters are specified with exactly this trade-off in mind. The second experiment shows the trap. The eighth-order filter with a cutoff of 0.5 Hz at 500 samples per second has poles very close to 1. SciPy itself warns that the polynomial's coefficients are badly conditioned (the cell silences that warning to keep the output readable), and computing the poles from it puts the largest one outside the unit circle: the filter is unstable, and its response to a constant input grows to an absurd number. The same filter as four second-order sections has all its poles safely inside, at a radius about 0.998, and settles at exactly 1 as a low-pass filter should. In practice, design and apply IIR filters as second-order sections, which is why SciPy offers output="sos" and functions such as sosfiltfilt.

## Reference: digital filters

- Difference equation y = Σb x − Σa y; H(e^{iω}) = B/A; gain |H|; group delay −d(arg H)/dω.
- FIR: finite response, always stable, linear phase if symmetric (delay (N − 1)/2). IIR: feedback, few coefficients, non-linear phase.
- Windowed-sinc FIR design: window sets stopband depth (rectangular ≈ −21 dB, Hamming ≈ −53 dB, Kaiser any); length sets transition width; kaiserord picks N.
- IIR orders for one specification: Butterworth > Chebyshev I/II > elliptic; stable iff all poles inside the unit circle.
- Zero-phase: forward–backward filtering (filtfilt) gives |H|², no delay; for real time use linear-phase FIR.
- Use second-order sections for IIR filters; high-order polynomials misplace poles.

As a transfer task, design a filter bank that splits an audio signal into low (below 300 Hz), middle and high (above 3 kHz) bands with linear-phase FIR filters whose outputs add back to the original, and check how closely they do. Then design an elliptic band-pass filter for the 8–12 Hz alpha rhythm of an EEG and compare its order with a Kaiser FIR filter of the same specification. The next lesson measures how signals resemble each other and themselves: cross-correlation and autocorrelation.
