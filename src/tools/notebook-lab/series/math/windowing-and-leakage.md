# Windowing and spectral leakage

Every measured spectrum is computed from a finite record, and cutting a record out of a longer signal is a multiplication by a **window**: one inside the record, zero outside. By the convolution theorem, multiplying in time smears in frequency, so every spectral line is replaced by a copy of the window's own spectrum. That smear is **leakage**. The spectrum lesson showed it and cured the worst of it with a Hann window. This lesson treats windowing as an engineering choice with measurable trade-offs, the way spectrum analysers and vibration software present it.

It explains leakage as the shape of the window's transform and measures the loss when a tone falls between bins; builds the standard table of window properties: main-lobe width, highest sidelobe, scalloping loss and equivalent noise bandwidth; uses it to find a tone ten thousand times weaker than its neighbour; shows why calibration uses a flat-top window and what that costs in noise; and designs a Kaiser window for a required sidelobe level.

Prerequisites: [seeing frequencies](#/notebook-lab?lesson=math-seeing-frequencies), [the discrete Fourier transform](#/notebook-lab?lesson=math-the-dft), [the Fourier transform](#/notebook-lab?lesson=math-the-fourier-transform) and [sampling theory and reconstruction](#/notebook-lab?lesson=math-nyquist-and-reconstruction). Run the demos in order: the first one imports the libraries the rest use.

## 1. Leakage is the window's spectrum

Take N samples of a tone at frequency f₀, multiplied by a window w. The DFT of the product is the window's spectrum W shifted to f₀ and sampled at the bin frequencies. For the rectangular window, W is the **Dirichlet kernel**, a periodic cousin of the sinc: a main lobe two bins wide on each side of its centre, then sidelobes whose first and highest is only 13 dB below the peak, decaying slowly, 6 dB per doubling of the distance.

If f₀ is exactly a bin frequency, every other bin falls on a zero of W, and the spectrum looks like a single clean line: leakage is hidden. If f₀ falls between bins, the bins sample W at its sidelobes, and energy appears everywhere. The peak bin also misses the top of the main lobe; the loss in its height, worst at half a bin offset, is the **scalloping loss**, 3.9 dB for the rectangular window: a tone between bins reads 36% low.

::: math
\[ \text{DFT}\{w_n e^{2\pi i f_0 n/f_s}\}_k = W\!\Big(\frac{k f_s}{N} - f_0\Big), \qquad W_{\text{rect}}(\nu) = \frac{\sin(\pi N\nu/f_s)}{\sin(\pi\nu/f_s)}\,e^{-i\pi(N-1)\nu/f_s} \]
In code: compute the DFT of a 64-sample tone at offsets of 0, 0.25 and 0.5 bins from bin 10 with a rectangular window, and print the peak value relative to N and the level 5 and 20 bins away; overlay the bins on the continuous window spectrum.
:::

Predict before running: with the tone exactly on bin 10, how much will appear 5 bins away? And at half a bin offset?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy.signal import windows

N = 64
n = np.arange(N)
db = lambda v: 20 * np.log10(np.maximum(np.abs(v), 1e-300))
rows = []
fig, ax = plt.subplots(figsize=(8, 3.5))
nu = np.linspace(0, 32, 4001)
for offset in (0.0, 0.25, 0.5):
    f0 = 10 + offset
    X = np.fft.fft(np.exp(2j * np.pi * f0 * n / N))
    rows.append({"offset (bins)": offset, "peak / N": round(np.max(np.abs(X)) / N, 4),
                 "scalloping loss (dB)": round(db(np.max(np.abs(X)) / N), 2),
                 "level 5 bins away (dB)": round(db(X[15] / N), 1), "level 20 bins away (dB)": round(db(X[30] / N), 1)})
    ax.plot(np.arange(N), db(X / N), "o", ms=3, label=f"bins, offset {offset}")
Wc = np.abs(np.sin(np.pi * (nu - 10.5)) / (N * np.sin(np.pi * (nu - 10.5) / N)))
ax.plot(nu, db(Wc), "k-", lw=0.6, label="window spectrum, centred at 10.5")
ax.set_xlim(0, 32); ax.set_ylim(-60, 3); ax.set_xlabel("bin"); ax.set_ylabel("dB relative to N"); ax.legend(fontsize=8)
plt.show()
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 offset (bins)  peak / N  scalloping loss (dB)  level 5 bins away (dB)  level 20 bins away (dB)
          0.00    1.0000                  0.00                  -314.5                   -333.0
          0.25    0.9003                 -0.91                   -26.4                    -37.5
          0.50    0.6367                 -3.92                   -22.9                    -34.4
```

With the tone exactly on bin 10, every other bin is zero to rounding level, below −250 dB: the sampled points land on the zeros of the Dirichlet kernel. Move the tone a quarter of a bin and the bins land on the sidelobes, about −26 dB five bins away and −38 dB twenty bins away; at half a bin the leakage is about 3 dB higher still. The peak bin reads 0.90 of the true amplitude at a quarter-bin offset and 0.64 at half a bin, a scalloping loss of 3.9 dB, the largest possible. The window has not changed; only where its spectrum is sampled has changed. That is why a spectrum can look perfect for one test tone and terrible for another a fraction of a hertz away.

## 2. The window table

A window that tapers smoothly to zero at both ends removes the jump at the ends of the record, so its spectrum has much lower sidelobes, but the taper effectively shortens the record, which widens the main lobe. Window design is the search for good compromises, and each window is described by a few standard numbers. The **highest sidelobe** sets how well a strong tone's leakage is contained. The **main-lobe width**, measured here as the full width at −3 dB, sets how close two tones can be and still be told apart. The **scalloping loss** is the worst amplitude error for a tone between bins. The **equivalent noise bandwidth** (ENBW), N·Σw²/(Σw)², in bins, says how much broadband noise each bin collects relative to a rectangular window, so a wide-ENBW window raises the noise floor.

::: math
\[ \text{coherent gain} = \frac{1}{N}\sum_n w_n, \qquad \text{ENBW} = N\frac{\sum_n w_n^2}{\big(\sum_n w_n\big)^2}\text{ bins}, \qquad \text{scalloping loss} = 20\log_{10}\frac{|W(\tfrac12\text{ bin})|}{|W(0)|} \]
In code: for the rectangular, Hann, Hamming, Blackman, Blackman–Harris, flat-top and Kaiser (β = 8.6) windows of length 64, compute the spectrum zero-padded 64 times; measure the highest sidelobe, the −3 dB width, the scalloping loss, the coherent gain and the ENBW.
:::

Predict before running: which window will have the lowest sidelobes, and which the smallest scalloping loss?

```python type
def window_metrics(w):
    Nw, pad = len(w), 64
    W = np.abs(np.fft.fft(w, pad * Nw))[: pad * Nw // 2]
    W = W / W[0]
    bins = np.arange(W.size) / pad
    WdB = db(W)
    first_null = np.argmax((WdB[1:-1] < WdB[:-2]) & (WdB[1:-1] <= WdB[2:])) + 1
    return {"highest sidelobe (dB)": round(WdB[first_null:].max(), 1),
            "-3 dB width (bins)": round(2 * bins[np.argmax(WdB < -3.0103)], 2),
            "scalloping loss (dB)": round(WdB[pad // 2], 2),
            "coherent gain": round(w.mean(), 3),
            "ENBW (bins)": round(Nw * np.sum(w**2) / np.sum(w)**2, 3)}

win_list = {
    "rectangular": windows.boxcar(N),
    "Hann": windows.hann(N, sym=False),
    "Hamming": windows.hamming(N, sym=False),
    "Blackman": windows.blackman(N, sym=False),
    "Blackman-Harris": windows.blackmanharris(N, sym=False),
    "flat-top": windows.flattop(N, sym=False),
    "Kaiser beta 8.6": windows.kaiser(N, 8.6, sym=False),
}
table = pd.DataFrame([{"window": k, **window_metrics(v)} for k, v in win_list.items()])
print(table.to_string(index=False))
```

```output
         window  highest sidelobe (dB)  -3 dB width (bins)  scalloping loss (dB)  coherent gain  ENBW (bins)
    rectangular                  -13.3                0.91                 -3.92          1.000        1.000
           Hann                  -31.5                1.47                 -1.42          0.500        1.500
        Hamming                  -42.4                1.31                 -1.75          0.540        1.363
       Blackman                  -58.1                1.66                 -1.10          0.420        1.727
Blackman-Harris                  -92.0                1.91                 -0.83          0.359        2.004
       flat-top                  -88.2                3.75                 -0.01          0.216        3.770
Kaiser beta 8.6                  -63.4                1.66                 -1.11          0.421        1.721
```

The table shows the trade-off clearly. The rectangular window has the narrowest main lobe, 0.91 bins at −3 dB, and the lowest noise bandwidth, but sidelobes at −13 dB and the worst scalloping. Hann lowers the highest sidelobe to −31.5 dB and Hamming, designed to cancel the first sidelobe, to −42 dB, with main lobes 1.5 and 1.3 bins wide. Blackman reaches −58 dB and Blackman–Harris about −92 dB, at the cost of main lobes nearly twice as wide as the rectangular window's. The flat-top window stands apart: its scalloping loss is essentially zero, a few hundredths of a decibel, but its main lobe is nearly 4 bins wide and its ENBW about 3.8 bins, so it collects almost four times as much noise per bin. Kaiser with β = 8.6 has the same main-lobe width as Blackman with sidelobes 5 dB lower. No window is best at everything; the right one depends on whether the job is resolving close tones, seeing weak ones, measuring amplitudes or keeping the noise floor low.

::: challenge Equivalent noise bandwidth [medium]
Write `enbw(w)` returning the equivalent noise bandwidth of a window in bins: N·Σw²/(Σw)², where N is the window's length.
```python starter
def enbw(w):
    w = np.asarray(w, dtype=float)
    return np.sum(w**2) / np.sum(w)
```
```python solution
def enbw(w):
    w = np.asarray(w, dtype=float)
    return len(w) * np.sum(w**2) / np.sum(w)**2
```
```python test
assert abs(enbw(np.ones(100)) - 1.0) < 1e-12, "The rectangular window has ENBW exactly 1 bin."
assert abs(enbw(windows.hann(128, sym=False)) - 1.5) < 1e-9, "The periodic Hann window has ENBW 1.5 bins."
assert abs(enbw(2.5 * windows.hann(128, sym=False)) - 1.5) < 1e-9, "Scaling a window does not change its ENBW."
"SUCCESS: You computed the equivalent noise bandwidth."
```
Hint: The formula is dimensionless only with the factor N in front and the square of the sum in the denominator, which also makes it unchanged when the window is scaled.
:::

## 3. Finding a weak tone beside a strong one

The sidelobe level matters most when a weak component sits near a strong one: a bearing defect next to a large shaft vibration, a faint harmonic next to a fundamental, a distant radio station next to a strong local one. A weak tone can be seen only where the strong tone's leakage is below it. With the rectangular window the leakage stays high for many bins, so a tone 80 dB weaker is invisible almost everywhere. Low-sidelobe windows push the leakage down quickly, but their wider main lobe hides anything very close.

::: math
\[ \text{weak tone visible at distance } d \iff A_{\text{weak}} \gtrsim A_{\text{strong}}\,|W(d)| \;\;(\text{plus the noise floor}) \]
In code: add a tone 80 dB weaker (amplitude 10⁻⁴) to a strong tone at 100.3 Hz, with 1,024 samples at 1,024 Hz, placing it 8 bins or 40 bins away; for each window, measure how far the spectrum at the weak tone's frequency rises above what the strong tone alone produces there, and call it visible if that is at least 6 dB.
:::

Predict before running: which windows will reveal the weak tone 40 bins away, and which 8 bins away?

```python type
Nl, fs_l = 1024, 1024.0
tl = np.arange(Nl) / fs_l
strong = np.sin(2 * np.pi * 100.3 * tl)
rows = []
for name, maker in (("rectangular", lambda m: windows.boxcar(m)), ("Hann", lambda m: windows.hann(m, sym=False)),
                    ("Blackman", lambda m: windows.blackman(m, sym=False)), ("Blackman-Harris", lambda m: windows.blackmanharris(m, sym=False)),
                    ("Kaiser beta 14", lambda m: windows.kaiser(m, 14, sym=False))):
    w = maker(Nl)
    row = {"window": name}
    for dist in (8, 40):
        f_weak = 100.3 + dist + 0.4
        weak = 1e-4 * np.sin(2 * np.pi * f_weak * tl)
        S_both = np.abs(np.fft.rfft((strong + weak) * w))
        S_strong = np.abs(np.fft.rfft(strong * w))
        k = int(round(f_weak))
        rise = db(S_both[k - 1:k + 2].max() / S_strong[k - 1:k + 2].max())
        row[f"{dist} bins away: rise (dB)"] = round(rise, 1)
        row[f"{dist} bins: visible"] = bool(rise >= 6)
    rows.append(row)
print(pd.DataFrame(rows).to_string(index=False))
```

```output
         window  8 bins away: rise (dB)  8 bins: visible  40 bins away: rise (dB)  40 bins: visible
    rectangular                    -0.0            False                     -0.0             False
           Hann                     0.4            False                     27.1              True
       Blackman                     1.3            False                     34.7              True
Blackman-Harris                    14.6             True                     41.2              True
 Kaiser beta 14                    39.9             True                     53.8              True
```

The rectangular window hides the weak tone at both distances: its leakage at 8 and even 40 bins is far above −80 dB, and the weak tone adds almost nothing. Hann's sidelobes fall fast, 18 dB per doubling of distance, so at 40 bins the leakage has dropped enough to reveal the tone, but at 8 bins it is still too high. Blackman–Harris and a Kaiser window with β = 14, both with sidelobes below −90 dB, reveal it at both distances, and Blackman, whose highest sidelobe is −58 dB, sits in between. To see weak components, choose a window whose sidelobes, at the distance that matters, lie below the level you are looking for; to separate close tones of similar size, prefer a narrow main lobe. Real instruments let the user switch for exactly this reason.

## 4. Measuring amplitudes: the flat-top window

The scalloping loss is an amplitude error that depends on where the tone falls relative to the bins, which the user does not control. For calibration, where a known tone's amplitude must be read accurately, the **flat-top** window is designed so that its main lobe is flat over a whole bin, and the peak bin reads the same however the tone falls. Its price is the wide main lobe and the large noise bandwidth of the table: with broadband noise present, each bin of a flat-top spectrum collects about 3.8 times as much noise power as a rectangular window's, a noise floor about 5.8 dB higher.

::: math
\[ \hat A = \frac{2\,\max_k |X_k|}{N\cdot\text{coherent gain}}, \qquad \text{noise floor per bin} \propto \sigma^2\cdot\text{ENBW} \]
In code: measure a tone of amplitude 1 at 21 offsets across one bin with the rectangular, Hann and flat-top windows, correcting by each window's coherent gain, and print the worst amplitude error; then measure the average noise power per bin for white noise with each window, relative to the rectangular window, and compare with the ENBW.
:::

Predict before running: how large is Hann's worst amplitude error, in per cent?

```python type
Na = 1024
na = np.arange(Na)
rng = np.random.default_rng(4)
noise = rng.normal(size=(200, Na))
rows = []
for name, w in (("rectangular", windows.boxcar(Na)), ("Hann", windows.hann(Na, sym=False)), ("flat-top", windows.flattop(Na, sym=False))):
    cg = w.mean()
    errs = []
    for delta in np.linspace(0, 1, 21):
        x = np.cos(2 * np.pi * (50 + delta) * na / Na)
        A_hat = 2 * np.max(np.abs(np.fft.rfft(x * w))) / (Na * cg)
        errs.append(abs(A_hat - 1))
    floor = np.mean(np.abs(np.fft.rfft(noise * w, axis=1))**2) / (Na * cg)**2
    rows.append({"window": name, "worst amplitude error (%)": round(100 * max(errs), 3), "noise power per bin": floor})
base = rows[0]["noise power per bin"]
for r in rows:
    r["noise floor vs rectangular (dB)"] = round(10 * math.log10(r["noise power per bin"] / base), 2)
    del r["noise power per bin"]
print(pd.DataFrame(rows).to_string(index=False))
print("10 log10(ENBW) for Hann and flat-top:", round(10 * math.log10(1.5), 2), round(10 * math.log10(Na * np.sum(windows.flattop(Na, sym=False)**2) / np.sum(windows.flattop(Na, sym=False))**2), 2))
```

```output
     window  worst amplitude error (%)  noise floor vs rectangular (dB)
rectangular                     36.034                             0.00
       Hann                     15.117                             1.74
   flat-top                      0.112                             5.74
10 log10(ENBW) for Hann and flat-top: 1.76 5.76
```

The rectangular window's amplitude reading is off by up to 36% for a tone between bins, and Hann's by up to about 15%. The flat-top window's worst error is about a tenth of a per cent: its reading is essentially independent of where the tone falls. The noise floors match the ENBW: Hann's is 1.74 dB above the rectangular window's, within the scatter of 200 noise records of 10 log₁₀ 1.5 = 1.76 dB, and the flat-top's is 5.74 dB above, against a predicted 5.76. The flat-top window is the right choice for reading the amplitude of a known, isolated tone, and the wrong one for finding weak tones in noise or resolving close ones. Hann is the common default because it sits in the middle of every trade-off.

::: challenge A periodic Hann window [easy]
Write `hann_periodic(N)` returning the periodic Hann window used for spectral analysis: w_n = ½(1 − cos(2πn/N)) for n = 0, …, N − 1.
```python starter
def hann_periodic(N):
    n = np.arange(N)
    return 0.5 * (1 - np.cos(2 * np.pi * n / (N - 1)))
```
```python solution
def hann_periodic(N):
    n = np.arange(N)
    return 0.5 * (1 - np.cos(2 * np.pi * n / N))
```
```python test
assert np.allclose(hann_periodic(16), windows.hann(16, sym=False)), "Must match scipy's periodic Hann window."
assert abs(hann_periodic(64).mean() - 0.5) < 1e-12, "The periodic Hann window has coherent gain exactly 1/2."
"SUCCESS: You built the periodic Hann window."
```
Hint: The periodic window divides by N, so that its next value, at n = N, would be the start of the next period; dividing by N − 1 gives the symmetric window used for filter design.
:::

## 5. Designing a window: Kaiser

Rather than choosing from a list, a window can be designed for a requirement. The **Kaiser window** has one parameter β that slides smoothly along the trade-off: β = 0 is the rectangular window, and larger β lowers the sidelobes and widens the main lobe. It is built from the modified Bessel function I₀ and approximates the window that concentrates the most energy in a given main-lobe width. Kaiser and Kuo gave an empirical formula for the β whose highest sidelobe lies A decibels below the main lobe, which makes the window easy to specify: choose the sidelobe level you need, compute β, and accept the main-lobe width that results.

::: math
\[ w_n = \frac{I_0\!\Big(\beta\sqrt{1 - \big(\tfrac{2n}{N-1} - 1\big)^2}\Big)}{I_0(\beta)}, \qquad \beta \approx \begin{cases} 0.12438(A + 6.3) & 60 < A < 120 \\ 0.76609(A - 13.26)^{0.4} + 0.09834(A - 13.26) & 13.26 < A \le 60 \end{cases} \]
In code: for required sidelobe levels of 30, 50, 70, 90 and 110 dB, compute Kaiser's β, build the window with 256 samples, and measure its actual highest sidelobe and its main-lobe width from null to null.
:::

Predict before running: going from 50 dB to 110 dB of sidelobe attenuation, how much wider does the main lobe become?

```python type
def kaiser_beta(A):
    if A > 60:
        return 0.12438 * (A + 6.3)
    if A > 13.26:
        return 0.76609 * (A - 13.26)**0.4 + 0.09834 * (A - 13.26)
    return 0.0

rows = []
for A in (30, 50, 70, 90, 110):
    beta = kaiser_beta(A)
    w = windows.kaiser(256, beta, sym=False)
    pad = 64
    W = np.abs(np.fft.fft(w, pad * 256))[: pad * 128]
    WdB = db(W / W[0])
    null = np.argmax((WdB[1:-1] < WdB[:-2]) & (WdB[1:-1] <= WdB[2:])) + 1
    rows.append({"required sidelobes (dB)": -A, "beta": round(beta, 2), "measured highest sidelobe (dB)": round(WdB[null:].max(), 1),
                 "main lobe null-to-null (bins)": round(2 * null / pad, 2)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 required sidelobes (dB)  beta  measured highest sidelobe (dB)  main lobe null-to-null (bins)
                     -30  4.01                           -30.0                           3.25
                     -50  6.85                           -50.0                           4.81
                     -70  9.49                           -70.1                           6.38
                     -90 11.98                           -89.7                           7.88
                    -110 14.47                          -109.7                           9.44
```

The formula delivers the requested sidelobe level each time to within a few tenths of a decibel, so the window really can be specified by a single number. The main lobe pays for the attenuation steadily: from 50 dB to 110 dB it doubles in width, from 4.8 to 9.4 bins null to null. Every extra 20 dB of dynamic range costs about one and a half bins of resolution. Filter design uses a different formula for β, because a filter's stopband attenuation depends on the window's accumulated sidelobes rather than on its highest one; using the filter formula here would give sidelobes about 20 dB worse than asked for. The same window, and the same formula, are used to design digital filters, the subject of a later lesson, because a filter's frequency response is the transform of its coefficients and faces exactly the same trade-off between sharpness and leakage.

## Reference: windowing and spectral leakage

- A record is the signal times a window; its DFT samples the window's spectrum centred on each tone. On-bin tones hide leakage.
- Rectangular: sidelobes −13 dB, falling 6 dB per doubling; scalloping loss up to 3.92 dB (36% low).
- Window numbers: highest sidelobe, −3 dB width, scalloping loss, coherent gain (mean of w), ENBW = NΣw²/(Σw)².
- Hann: −31.5 dB, ENBW 1.5; Hamming ≈ −43 dB; Blackman ≈ −58 dB; Blackman–Harris ≈ −92 dB; flat-top: no scalloping, ENBW ≈ 3.8.
- Weak tones need low sidelobes at their distance; close tones need a narrow main lobe; amplitudes need flat-top; noise floor ∝ ENBW.
- Kaiser: β from the required attenuation A; main lobe widens as A grows.

As a transfer task, record or synthesise a vibration signal with a strong 1× shaft tone and a bearing tone 70 dB weaker at a non-integer order, and choose a window and record length that make the bearing tone visible; justify the choice from the window table. Then measure the amplitude of a calibration tone at a random frequency with the Hann and flat-top windows and compare the errors. The next lesson studies the operation behind windows, filters and much else: convolution.
