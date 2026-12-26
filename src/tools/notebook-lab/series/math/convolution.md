# Convolution

Clap in a cathedral and the sound you hear is your clap followed by thousands of fading echoes. Play music there and every note gets the same treatment: the music you hear is the original with a copy of the cathedral's echo pattern added for every instant of sound, each scaled by how loud that instant was. That combining operation is **convolution**, and the echo pattern of a single clap, the **impulse response**, describes the cathedral completely. The same operation blurs photographs, smooths noisy data, shapes the sound of guitar pedals, adds up random variables and multiplies polynomials.

Earlier lessons met convolution as the distribution of a sum, as the DFT's circular product and as the route to fast multiplication. This lesson makes it the central idea of linear systems. It shows that a system's impulse response predicts its response to anything; compares smoothing kernels by their effect on noise and edges, and watches repeated smoothing turn into a Gaussian; convolves images, splitting a 2D blur into two cheap 1D passes; processes a long signal in blocks with the FFT, as real-time audio does; and tries to undo a blur, discovering why that needs regularisation.

Prerequisites: [the discrete Fourier transform](#/notebook-lab?lesson=math-the-dft), [the fast Fourier transform](#/notebook-lab?lesson=math-the-fft), [windowing and spectral leakage](#/notebook-lab?lesson=math-windowing-and-leakage) and [joint distributions](#/notebook-lab?lesson=math-joint-distributions). Run the demos in order: the first one imports the libraries the rest use.

## 1. The impulse response predicts everything

A system is **linear** if scaling and adding inputs scales and adds outputs, and **time-invariant** if delaying the input just delays the output. Any input sequence is a sum of scaled, shifted impulses: x[n] = Σₘ x[m]δ[n − m]. If h is the response to a single impulse δ, linearity and time invariance force the response to x to be the same sum of scaled, shifted copies of h. That sum is the convolution y = x * h. Computing one output means flipping h, sliding it to position n, multiplying by x and adding: "flip, slide, multiply, add".

A simple example is a resistor–capacitor low-pass circuit sampled every Δt. Its update y[n] = a·y[n − 1] + (1 − a)x[n], with a = e^{−Δt/RC}, has impulse response h[n] = (1 − a)aⁿ, an exponential decay. Convolving any input with that h must give exactly what running the update gives.

::: math
\[ y[n] = (x * h)[n] = \sum_{m} x[m]\,h[n - m], \qquad \text{RC: } h[n] = (1 - a)a^n, \;\; a = e^{-\Delta t/RC} \]
In code: compute the RC circuit's impulse response by feeding in a single impulse; convolve a noisy square pulse with it and compare with running the update directly; then check linearity and time invariance numerically.
:::

Predict before running: the impulse response is cut off after 400 samples, with a = 0.95. How closely will the convolution match the update?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal, ndimage

a = 0.95
def rc_run(x):
    y = np.zeros(len(x)); prev = 0.0
    for i, v in enumerate(x):
        prev = a * prev + (1 - a) * v
        y[i] = prev
    return y

impulse = np.zeros(400); impulse[0] = 1.0
h = rc_run(impulse)
print("impulse response h[0..4]:", np.round(h[:5], 5), f"... h[399] = {h[399]:.1e}")
rng = np.random.default_rng(2)
x = np.where((np.arange(600) >= 100) & (np.arange(600) < 300), 1.0, 0.0) + 0.2 * rng.normal(size=600)
y_conv = np.convolve(x, h)[:600]
y_run = rc_run(x)
print(f"convolution against direct update: max difference {np.max(np.abs(y_conv - y_run)):.1e}")
x2 = np.sin(np.arange(600) / 15)
lin = np.max(np.abs(rc_run(2 * x + 3 * x2) - (2 * rc_run(x) + 3 * rc_run(x2))))
shifted = np.max(np.abs(rc_run(np.concatenate([np.zeros(50), x]))[50:] - rc_run(x)))
print(f"linearity: max |T(2x + 3x2) - (2Tx + 3Tx2)| = {lin:.1e}; time invariance: max difference after a 50-sample delay = {shifted:.1e}")
plt.figure(figsize=(8, 3)); plt.plot(x, lw=0.6, label="input"); plt.plot(y_conv, lw=1.5, label="x * h"); plt.legend(); plt.xlabel("sample"); plt.show()
```

```output
impulse response h[0..4]: [0.05    0.0475  0.04513 0.04287 0.04073] ... h[399] = 6.5e-11
convolution against direct update: max difference 1.2e-09
linearity: max |T(2x + 3x2) - (2Tx + 3Tx2)| = 2.2e-15; time invariance: max difference after a 50-sample delay = 0.0e+00
```

The impulse response starts at 1 − a = 0.05 and falls by a factor of 0.95 each step, down to 6.5 × 10⁻¹¹ after 400 samples. Convolving the noisy pulse with it reproduces the step-by-step update to within about 10⁻⁹, exactly the size of the part of h that was cut off (the tail beyond sample 399 sums to 6.5 × 10⁻¹¹ × 0.95/0.05 ≈ 1.2 × 10⁻⁹), so the 400 numbers of h really do contain everything the circuit does. The linearity and time-invariance checks pass to rounding level, which is what makes the impulse response sufficient: for a system that was not linear and time-invariant, for instance one that clips loud signals, no single impulse response could predict its output. The plot shows the circuit doing its job: the noise is smoothed and the pulse's edges become exponential rises and falls.

::: challenge Convolution by flipping and sliding [easy]
Write `convolve_direct(x, h)` returning the full linear convolution of two 1D arrays, of length len(x) + len(h) − 1, using loops: y[n] = Σₘ x[m]h[n − m] over the indices where both exist.
```python starter
def convolve_direct(x, h):
    return np.correlate(x, h, mode="full")
```
```python solution
def convolve_direct(x, h):
    y = np.zeros(len(x) + len(h) - 1)
    for m in range(len(x)):
        for k in range(len(h)):
            y[m + k] += x[m] * h[k]
    return y
```
```python test
_x = np.random.default_rng(13).normal(size=20)
_h = np.array([1.0, 0.5, 0.25, -0.3])
assert np.allclose(convolve_direct(_x, _h), np.convolve(_x, _h)), "Must equal np.convolve for an asymmetric kernel."
assert np.allclose(convolve_direct(np.array([1.0, 2.0]), np.array([0.0, 1.0, 1.0])), [0, 1, 3, 2]), "A small worked example."
"SUCCESS: You computed a convolution."
```
Hint: Correlation slides h without flipping it, which gives the same answer only for symmetric kernels; adding x[m]·h[k] into position m + k flips automatically.
:::

## 2. Smoothing kernels and the central limit theorem

Smoothing noisy data is convolution with a kernel that sums to 1. The **moving average**, a box of L equal weights, is the simplest. A **Gaussian kernel** weights nearby samples more than distant ones. The two can be compared fairly by giving them the same standard deviation. In time, both reduce noise and blur sharp edges. In frequency, convolution becomes multiplication by the kernel's transform, and there they differ sharply: the box's transform is a sinc, with sidelobes that let through some high-frequency noise and even flip its sign, while the Gaussian's transform is a Gaussian, smoothly falling with no sidelobes.

Convolving a box with itself gives a triangle, and convolving again gives a smooth bell. Variances add under convolution, just as they do for sums of independent random variables, and repeated convolution of any reasonable kernel tends to a Gaussian: the central limit theorem, seen as smoothing.

::: math
\[ (x * k)[n] = \sum_j k[j]\,x[n - j], \;\; \sum_j k[j] = 1, \qquad \widehat{x * k} = \hat x\,\hat k, \qquad \sigma^2_{k_1 * k_2} = \sigma^2_{k_1} + \sigma^2_{k_2} \]
In code: smooth a noisy step with a 21-point moving average and a Gaussian of the same standard deviation; measure the remaining noise, the 10–90% rise distance of the step and each kernel's largest frequency-response sidelobe; then convolve the box with itself twice and compare with the Gaussian of the same variance.
:::

Predict before running: which kernel removes more noise, and which keeps the step sharper?

```python type
L = 21
box = np.ones(L) / L
sigma = math.sqrt((L**2 - 1) / 12)
jg = np.arange(-40, 41)
gauss = np.exp(-jg**2 / (2 * sigma**2)); gauss /= gauss.sum()
noise = np.random.default_rng(6).normal(size=20_000)
step = np.where(np.arange(400) >= 200, 1.0, 0.0)
rows = []
for name, k in (("moving average, 21 points", box), ("Gaussian, same sigma", gauss)):
    out_noise = np.convolve(noise, k, mode="valid")
    s = np.convolve(step, k, mode="same")
    rise = np.argmax(s >= 0.9) - np.argmax(s >= 0.1)
    K = np.abs(np.fft.rfft(k, 4096))
    first_null = np.argmax((K[1:-1] < K[:-2]) & (K[1:-1] <= K[2:])) + 1
    side = 20 * math.log10(K[first_null:].max() / K[0]) if K[first_null:].max() > 1e-12 else -np.inf
    rows.append({"kernel": name, "sigma (samples)": round(math.sqrt(np.sum(np.arange(len(k))**2 * k) - np.sum(np.arange(len(k)) * k)**2), 2),
                 "noise RMS after": round(out_noise.std(), 4), "10-90% rise (samples)": int(rise),
                 "largest sidelobe of response (dB)": round(side, 1)})
print(pd.DataFrame(rows).to_string(index=False))

box3 = np.convolve(np.convolve(box, box), box)
var3 = 3 * sigma**2
j3 = np.arange(len(box3)) - (len(box3) - 1) / 2
g3 = np.exp(-j3**2 / (2 * var3)); g3 /= g3.sum()
print(f"\nbox * box * box: variance {np.sum(j3**2 * box3):.2f} (three times {sigma**2:.2f}); max difference from a Gaussian of that variance "
      f"{np.max(np.abs(box3 - g3)):.1e}, relative to its peak {np.max(np.abs(box3 - g3)) / box3.max():.1%}")
```

```output
                   kernel  sigma (samples)  noise RMS after  10-90% rise (samples)  largest sidelobe of response (dB)
moving average, 21 points             6.06           0.2208                     16                              -13.2
     Gaussian, same sigma             6.06           0.2183                     16                             -216.3

box * box * box: variance 110.00 (three times 36.67); max difference from a Gaussian of that variance 2.4e-03, relative to its peak 6.8%
```

Both kernels have the same standard deviation, about 6.1 samples, and they leave almost the same noise and blur the step over a similar distance; on these time-domain measures neither wins by much. The difference is in frequency. The moving average's response has sidelobes about 13 dB below its peak, so noise at those frequencies passes at a fifth of its strength and with its sign inverted. The Gaussian's response has no sidelobes at all. Its transform falls smoothly, which is why it is preferred when the smoothed signal will be differentiated or analysed further. Three boxes convolved together already have the variance the theory predicts, three times one box's, and their shape is already close to a Gaussian's, differing by at most 7% of the peak height: repeated averaging produces the bell curve, just as repeated adding of random variables does.

## 3. Convolution in two dimensions

An image is blurred, sharpened or searched for edges by convolving it with a small 2D kernel: each output pixel is a weighted sum of its neighbourhood. A k × k kernel costs k² multiplications per pixel. Many useful kernels are **separable**, the product of a row kernel and a column kernel, k(i, j) = u(i)v(j), and then the 2D convolution equals a 1D convolution along every row followed by one along every column, costing only 2k per pixel. The 2D Gaussian is separable, which is why large blurs are cheap.

**Edge detection** uses derivative kernels. The Sobel kernels estimate the horizontal and vertical derivatives, and the size of the resulting gradient is large on edges. Derivatives amplify noise, as earlier lessons found, so edges are usually found after smoothing; the smoothing and the derivative combine into one convolution, since convolution is associative.

::: math
\[ k(i, j) = u(i)\,v(j) \;\Rightarrow\; x * k = (x *_{\text{rows}} v) *_{\text{cols}} u, \qquad S_x = \begin{pmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{pmatrix}, \quad |\nabla| \approx \sqrt{(x * S_x)^2 + (x * S_y)^2} \]
In code: build a noisy 200 × 200 image of a square and a disc; blur it with a 25 × 25 Gaussian kernel directly in 2D and by two 1D passes, and compare results and costs; then compute the Sobel gradient with and without smoothing first, and compare the average gradient on the true edges with that elsewhere.
:::

Predict before running: smoothing blurs the edges. Will it make them easier or harder to detect?

```python type
Mi = 200
yy, xx = np.mgrid[0:Mi, 0:Mi]
clean = np.zeros((Mi, Mi))
clean[40:100, 40:100] = 1.0
clean[(yy - 140)**2 + (xx - 130)**2 < 35**2] = 0.6
img = clean + 0.25 * np.random.default_rng(9).normal(size=(Mi, Mi))

s2 = 3.0
u = np.exp(-np.arange(-12, 13)**2 / (2 * s2**2)); u /= u.sum()
K2 = np.outer(u, u)
direct = signal.convolve2d(img, K2, mode="same", boundary="symm")
separable = ndimage.convolve1d(ndimage.convolve1d(img, u, axis=0, mode="reflect"), u, axis=1, mode="reflect")
print(f"2D Gaussian 25 x 25: direct vs two 1D passes, max difference {np.max(np.abs(direct - separable)):.1e}; "
      f"multiplications per pixel {K2.size} vs {2 * u.size}")

edges_true = ndimage.binary_dilation(ndimage.sobel(clean, 0)**2 + ndimage.sobel(clean, 1)**2 > 0, iterations=1)
def edge_contrast(im):
    g = np.hypot(ndimage.sobel(im, 0), ndimage.sobel(im, 1))
    return g[edges_true].mean() / g[~edges_true].mean()
print(f"Sobel edge contrast (mean gradient on edges / elsewhere): raw image {edge_contrast(img):.2f}, after Gaussian smoothing {edge_contrast(separable):.2f}")
fig, ax = plt.subplots(1, 3, figsize=(11, 3.5))
for a_, im, title in zip(ax, (img, separable, np.hypot(ndimage.sobel(separable, 0), ndimage.sobel(separable, 1)))
                         , ("noisy image", "Gaussian blur, sigma 3", "Sobel gradient after blur")):
    a_.imshow(im, cmap="gray"); a_.set_title(title); a_.axis("off")
plt.tight_layout(); plt.show()
```

```output
2D Gaussian 25 x 25: direct vs two 1D passes, max difference 3.1e-15; multiplications per pixel 625 vs 50
Sobel edge contrast (mean gradient on edges / elsewhere): raw image 1.97, after Gaussian smoothing 9.27
```

The direct 2D convolution and the two 1D passes agree to rounding level, but the separable version needs 50 multiplications per pixel instead of 625, a saving that grows with the kernel's size. On the raw image the Sobel gradient is dominated by noise, and the edges stand out only weakly from the speckle around them. After smoothing, the edges are blurred over a few pixels, but the noise is suppressed far more, and the average gradient on the true edges becomes about 9 times larger than elsewhere, against only 2 times on the raw image. Smoothing first trades a little positional sharpness for much better detection, which is the idea behind the Canny edge detector and behind the first layers of convolutional neural networks, which learn their own kernels.

## 4. Long signals in blocks: overlap-add

Adding reverberation to audio means convolving it with a room's impulse response, which may last seconds: tens of thousands of samples. Direct convolution costs the product of the two lengths, far too much for real time, and the FFT route of the DFT lesson needs the whole signal at once. **Overlap-add** solves both problems. Cut the input into blocks of B samples. Convolve each block with h using FFTs of size at least B + len(h) − 1, which gives a result B + len(h) − 1 samples long. Each block's result overlaps the next one's start by len(h) − 1 samples; adding the overlapping parts gives exactly the full linear convolution, because convolution is linear and the blocks add up to the input. Each output block is ready as soon as its input block has arrived, so the delay is one block.

::: math
\[ x = \sum_b x_b, \quad x_b = x\cdot\mathbf 1_{[bB, (b+1)B)} \;\Rightarrow\; x * h = \sum_b (x_b * h), \qquad \text{FFT size} \ge B + L_h - 1 \]
In code: build a synthetic room impulse response of 4,000 samples (decaying noise) and a 200,000-sample signal; convolve them by overlap-add with blocks of 4,096 and FFTs of 8,192; compare with SciPy's whole-signal FFT convolution; and count the multiplications against the direct method.
:::

Predict before running: at 48,000 samples per second, how much delay does a block of 4,096 samples add?

```python type
rng = np.random.default_rng(21)
Lh = 4000
h_room = rng.normal(size=Lh) * np.exp(-np.arange(Lh) / 800)
h_room /= np.sqrt(np.sum(h_room**2))
dry = rng.normal(size=200_000)

def overlap_add(x, h, B):
    nfft = 1 << (B + len(h) - 2).bit_length()
    H = np.fft.rfft(h, nfft)
    y = np.zeros(len(x) + len(h) - 1)
    blocks = 0
    for start in range(0, len(x), B):
        seg = x[start:start + B]
        yb = np.fft.irfft(np.fft.rfft(seg, nfft) * H, nfft)[: len(seg) + len(h) - 1]
        y[start:start + len(yb)] += yb
        blocks += 1
    return y, nfft, blocks

wet, nfft, blocks = overlap_add(dry, h_room, 4096)
ref = signal.fftconvolve(dry, h_room)
direct_mults = len(dry) * Lh
ola_mults = blocks * (2 * (nfft // 2) * int(math.log2(nfft)) + nfft // 2)
print(f"overlap-add: {blocks} blocks, FFT size {nfft}; max difference from whole-signal FFT convolution {np.max(np.abs(wet - ref)):.1e}")
print(f"multiplications: direct {direct_mults:.2e}, overlap-add about {ola_mults:.2e} ({direct_mults / ola_mults:.0f} times fewer)")
print(f"delay at 48 kHz: one block = {4096 / 48000 * 1000:.0f} ms; the room response lasts {Lh / 48000 * 1000:.0f} ms")
```

```output
overlap-add: 49 blocks, FFT size 8192; max difference from whole-signal FFT convolution 3.3e-15
multiplications: direct 8.00e+08, overlap-add about 5.42e+06 (148 times fewer)
delay at 48 kHz: one block = 85 ms; the room response lasts 83 ms
```

Overlap-add with 49 blocks reproduces SciPy's whole-signal FFT convolution to rounding level, so cutting the signal into blocks loses nothing. It needs about 150 times fewer multiplications than direct convolution with a 4,000-sample response, and each output block is available 85 ms after its input block arrives. Real-time convolution reverbs shorten that delay further by splitting the impulse response itself into a short first part, convolved directly or with small blocks, and longer later parts handled with larger FFTs. The same block structure runs inside every streaming audio and radio receiver.

::: challenge Overlap-add [medium]
Write `overlap_add_conv(x, h, B)` returning the full linear convolution of x and h, computed by cutting x into blocks of B samples, convolving each with h (np.convolve is fine), and adding each block's result into the output starting at the block's position.
```python starter
def overlap_add_conv(x, h, B):
    pieces = [np.convolve(x[s:s + B], h)[:len(x[s:s + B])] for s in range(0, len(x), B)]
    return np.concatenate(pieces)
```
```python solution
def overlap_add_conv(x, h, B):
    y = np.zeros(len(x) + len(h) - 1)
    for s in range(0, len(x), B):
        yb = np.convolve(x[s:s + B], h)
        y[s:s + len(yb)] += yb
    return y
```
```python test
_x = np.random.default_rng(31).normal(size=1000)
_h = np.random.default_rng(32).normal(size=37)
assert np.allclose(overlap_add_conv(_x, _h, 64), np.convolve(_x, _h)), "Blocks of 64 must give the full convolution."
assert np.allclose(overlap_add_conv(_x, _h, 1000), np.convolve(_x, _h)), "One block is the ordinary convolution."
"SUCCESS: You convolved a long signal in blocks."
```
Hint: Each block's convolution is len(h) − 1 samples longer than the block; those extra samples must be added into the start of the next block's region, not thrown away.
:::

## 5. Undoing a blur: deconvolution

If y = x * h is a blurred measurement, it seems that dividing transforms, X = Y/H, would recover x. It fails badly. A blur's transform H is tiny at high frequencies, which is exactly what blurring means, and dividing by tiny numbers multiplies whatever noise is there by enormous factors. Deconvolution is an ill-conditioned problem, in the sense of the conditioning lessons. The cure is **regularisation**: divide gently, by |H|² + λ instead of |H|², which leaves frequencies with strong signal almost untouched and refuses to amplify those where the blur has destroyed the information. This is the **Wiener filter** in its simplest form, and choosing λ is a trade-off between remaining blur and amplified noise.

::: math
\[ \hat X = \frac{Y}{H} \;\;(\text{unstable}), \qquad \hat X_\lambda = \frac{\overline{H}\,Y}{|H|^2 + \lambda} \;\;(\text{regularised}) \]
In code: blur a piecewise-constant signal of 512 samples with a Gaussian kernel of width 4 (circularly), add noise of size 0.01, and reconstruct it by plain division and by regularised division with λ from 10⁻⁸ to 10⁻¹; print the error of each against the true signal and against the blurred measurement.
:::

Predict before running: the noise is only 1% of the signal. How large will the error of plain division be?

```python type
Nd = 512
rng = np.random.default_rng(17)
edges_at = np.sort(rng.choice(np.arange(20, Nd - 20), 12, replace=False))
truth = np.zeros(Nd)
level = 0.0
for i in range(Nd):
    if i in edges_at:
        level = rng.uniform(0, 1)
    truth[i] = level
jd = np.minimum(np.arange(Nd), Nd - np.arange(Nd))
kern = np.exp(-jd**2 / (2 * 4.0**2)); kern /= kern.sum()
H = np.fft.fft(kern)
measured = np.fft.ifft(np.fft.fft(truth) * H).real + 0.01 * rng.normal(size=Nd)
Y = np.fft.fft(measured)
rms = lambda v: math.sqrt(np.mean((v - truth)**2))
print(f"smallest |H| = {np.abs(H).min():.1e}; blurred measurement error {rms(measured):.4f}")
print(f"plain division Y/H: error {rms(np.fft.ifft(Y / H).real):.2e}")
rows = []
for lam in (1e-8, 1e-6, 1e-4, 1e-3, 1e-2, 1e-1):
    est = np.fft.ifft(np.conj(H) * Y / (np.abs(H)**2 + lam)).real
    rows.append({"lambda": f"{lam:.0e}", "error": round(rms(est), 4)})
print(pd.DataFrame(rows).to_string(index=False))
best = min(rows, key=lambda r: r["error"])
est_best = np.fft.ifft(np.conj(H) * Y / (np.abs(H)**2 + float(best["lambda"]))).real
plt.figure(figsize=(8, 3)); plt.plot(truth, "k", lw=1, label="true"); plt.plot(measured, lw=0.8, label="blurred + noise")
plt.plot(est_best, lw=0.8, label=f"regularised, lambda = {best['lambda']}"); plt.legend(fontsize=8); plt.show()
```

```output
smallest |H| = 2.0e-31; blurred measurement error 0.0671
plain division Y/H: error 1.84e+27
lambda  error
 1e-08 8.2695
 1e-06 0.9357
 1e-04 0.1082
 1e-03 0.0627
 1e-02 0.0543
 1e-01 0.0727
```

The Gaussian blur's transform falls to an astronomically small value at the highest frequencies, so plain division multiplies the noise there by an equally astronomical factor, and the "deconvolved" signal is pure garbage, with an error many orders of magnitude larger than the signal itself. Regularised division behaves sensibly. With λ too small it still amplifies noise and the error is large; with λ too large it hardly deconvolves at all and the error approaches the blurred measurement's; in between, around λ = 10⁻², the error is 0.054 against the measurement's 0.067, with sharper edges and a little ringing. The gain is modest, about 20%, because a blur of width 4 has pushed most of the edges' fine detail below the noise. Information destroyed by the blur cannot be recovered, only the information that survived above the noise. Every practical deblurring method, from telescope image restoration to medical scanners, contains some version of λ.

## Reference: convolution

- y = x * h, y[n] = Σx[m]h[n − m]; a linear time-invariant system is completely described by its impulse response h.
- Convolution in time is multiplication in frequency. Box kernels have sinc responses with −13 dB sidelobes; Gaussian kernels have none. Variances add; repeated convolution tends to a Gaussian.
- 2D: separable kernels (Gaussian) cost 2k instead of k² per pixel; smooth before differentiating (Sobel) to find edges.
- Overlap-add: blocks of B, FFTs of size ≥ B + L_h − 1, add the overlapping tails; delay one block.
- Deconvolution Y/H is ill-conditioned; regularise: H̄Y/(|H|² + λ).

As a transfer task, record or synthesise a short melody and a clap in a stairwell (or model the clap's echo as decaying noise), and convolve them to hear the stairwell's acoustics added to the melody. Then blur a photograph with a known Gaussian, add a little noise, and find the λ that gives the sharpest restoration without visible noise. The next lesson turns convolution into a design tool: digital filters.
