# The fast Fourier transform

The discrete Fourier transform of N samples, computed straight from its definition, takes N² multiplications: N outputs, each a sum of N terms. For a second of CD-quality audio, 44,100 samples, that is about two billion multiplications; for a megapixel image, a trillion. The **fast Fourier transform** (FFT) computes exactly the same numbers in about N log₂ N operations: for the audio, under a million. Published by Cooley and Tukey in 1965 (and known to Gauss in 1805), it is often listed among the most important algorithms of the twentieth century, because it made spectral analysis, digital filtering, image compression and fast convolution practical.

This lesson builds the FFT from one idea, splitting a transform into two half-size transforms, and counts its work. It then writes the algorithm without recursion, the way libraries do, using the bit-reversal permutation; handles lengths that are not powers of two, including primes, with Bluestein's trick; measures the FFT's accuracy against the direct sum; and uses the two-dimensional FFT to remove stripes from an image.

Prerequisites: [the discrete Fourier transform](#/notebook-lab?lesson=math-the-dft), [roots of complex numbers](#/notebook-lab?lesson=math-roots-of-unity), [floating-point numbers](#/notebook-lab?lesson=math-floating-point) and [recurrences](#/notebook-lab?lesson=math-recurrences). Run the demos in order: the first one imports the libraries the rest use.

## 1. Divide and conquer

Split the N samples, N even, into those with even index and those with odd index. Each half has N/2 samples and its own DFT, E_k and O_k. Because ω_N² = ω_{N/2}, the even-indexed terms of the full DFT form exactly E_k, and the odd-indexed terms form ω_N^k O_k. So X_k = E_k + ω^k O_k. The half-size transforms repeat with period N/2, and ω^{k+N/2} = −ω^k, so the second half of the outputs comes almost for free: X_{k+N/2} = E_k − ω^k O_k. This pair of formulas is called a **butterfly**, after the shape of its diagram.

If N is a power of two the halves can be split again, down to transforms of length 1, which are the samples themselves. There are log₂ N levels of splitting, and each level does N/2 butterflies, each with one multiplication by a **twiddle factor** ω^k. The total is (N/2)log₂ N multiplications. The work satisfies the recurrence C(N) = 2C(N/2) + N/2, whose solution is the same.

::: math
\[ X_k = E_k + \omega_N^k O_k, \qquad X_{k + N/2} = E_k - \omega_N^k O_k, \qquad k = 0, \dots, \tfrac N2 - 1, \qquad C(N) = 2C(\tfrac N2) + \tfrac N2 = \tfrac N2\log_2 N \]
In code: write a recursive radix-2 FFT that counts its twiddle multiplications; check it against np.fft.fft for N = 8 to 4,096; and compare the count with (N/2)log₂ N and with the N² of the direct sum.
:::

Predict before running: for N = 4,096, how many times fewer multiplications does the FFT need than the direct sum?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

mult_count = 0
def fft_rec(x):
    global mult_count
    N = len(x)
    if N == 1:
        return x.astype(complex)
    E = fft_rec(x[0::2])
    O = fft_rec(x[1::2])
    tw = np.exp(-2j * np.pi * np.arange(N // 2) / N) * O
    mult_count += N // 2
    return np.concatenate([E + tw, E - tw])

rows = []
rng = np.random.default_rng(1)
for p in (3, 6, 9, 12):
    N = 2**p
    x = rng.normal(size=N)
    mult_count = 0
    X = fft_rec(x)
    rows.append({"N": N, "matches np.fft": np.allclose(X, np.fft.fft(x)), "twiddle multiplications": mult_count,
                 "(N/2) log2 N": N // 2 * p, "direct N^2": N * N, "saving": f"{N * N / mult_count:.0f}x"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
   N  matches np.fft  twiddle multiplications  (N/2) log2 N  direct N^2 saving
   8            True                       12            12          64     5x
  64            True                      192           192        4096    21x
 512            True                     2304          2304      262144   114x
4096            True                    24576         24576    16777216   683x
```

The recursive FFT agrees with NumPy's at every size, and its multiplication count equals (N/2)log₂ N exactly, as the recurrence predicts. The saving grows with N: for 8 samples the FFT needs 12 multiplications against 64, but for 4,096 samples it needs 24,576 against nearly 17 million, a factor of 683. Since the saving is N²/((N/2)log₂ N) = 2N/log₂ N, doubling N almost doubles it. For a million samples it is about 100,000, which turns hours into a fraction of a second.

::: challenge A recursive FFT [medium]
Write `fft_radix2(x)` returning the DFT of an array whose length is a power of two, by splitting into even- and odd-indexed halves, transforming each recursively, and combining them with the butterfly X_k = E_k + ω^k O_k, X_{k+N/2} = E_k − ω^k O_k with ω = e^{−2πi/N}.
```python starter
def fft_radix2(x):
    x = np.asarray(x, dtype=complex)
    N = len(x)
    if N == 1:
        return x
    E = fft_radix2(x[0::2])
    O = fft_radix2(x[1::2])
    return np.concatenate([E + O, E - O])
```
```python solution
def fft_radix2(x):
    x = np.asarray(x, dtype=complex)
    N = len(x)
    if N == 1:
        return x
    E = fft_radix2(x[0::2])
    O = fft_radix2(x[1::2])
    t = np.exp(-2j * np.pi * np.arange(N // 2) / N) * O
    return np.concatenate([E + t, E - t])
```
```python test
for _p in (1, 3, 7):
    _x = np.random.default_rng(30 + _p).normal(size=2**_p) + 1j * np.random.default_rng(40 + _p).normal(size=2**_p)
    assert np.allclose(fft_radix2(_x), np.fft.fft(_x)), f"Must match np.fft.fft for N = {2**_p}."
"SUCCESS: You wrote a fast Fourier transform."
```
Hint: The odd half must be multiplied by the twiddle factors e^{−2πik/N} for k = 0, …, N/2 − 1 before it is added and subtracted.
:::

## 2. Without recursion: bit reversal

Libraries avoid recursion. Follow the splitting all the way down: at the first level the samples are sorted by the last bit of their index (even before odd), at the next level by the second-last bit, and so on. At the bottom the samples sit in the order of their indices with the bits written backwards: for N = 8, index 1 = 001 goes to position 100 = 4, index 3 = 011 goes to 110 = 6. This is the **bit-reversal permutation**. After reordering the input this way, the FFT is log₂ N passes of butterflies over the array, first combining neighbours into transforms of length 2, then pairs of those into length 4, and so on. Each pass can overwrite the array in place, so no extra memory is needed.

In NumPy, each pass can be written as a few whole-array operations, which makes the iterative version far faster than the recursive one in Python, though nowhere near the compiled library.

::: math
\[ \text{position}(n) = \operatorname{reverse}_{\log_2 N}(n), \qquad \text{pass } s = 1, \dots, \log_2 N: \text{ butterflies on blocks of size } m = 2^s \text{ with twiddles } \omega_m^j \]
In code: print the bit-reversal permutation for N = 8 and 16; write the iterative FFT with one vectorised butterfly pass per level; check it against np.fft.fft; and print how many passes it makes.
:::

Predict before running: for N = 16, where does sample 1 go, and where does sample 6 go?

```python type
def bit_reverse_perm(N):
    bits = N.bit_length() - 1
    return [int(format(n, f"0{bits}b")[::-1], 2) for n in range(N)]

for N in (8, 16):
    print(f"N = {N:2d}: bit-reversed order {bit_reverse_perm(N)}")

def fft_iter(x):
    x = np.asarray(x, dtype=complex)
    N = len(x)
    a = x[bit_reverse_perm(N)].copy()
    passes, m = 0, 2
    while m <= N:
        half = m // 2
        tw = np.exp(-2j * np.pi * np.arange(half) / m)
        blocks = a.reshape(-1, m)
        top = blocks[:, :half].copy()
        bot = blocks[:, half:] * tw
        blocks[:, :half] = top + bot
        blocks[:, half:] = top - bot
        a = blocks.reshape(-1)
        passes += 1
        m *= 2
    return a, passes

for N in (8, 1024, 2**16):
    x = np.random.default_rng(N).normal(size=N)
    X, passes = fft_iter(x)
    print(f"N = {N:6d}: matches np.fft.fft: {np.allclose(X, np.fft.fft(x))}, passes = {passes} (log2 N = {int(math.log2(N))})")
```

```output
N =  8: bit-reversed order [0, 4, 2, 6, 1, 5, 3, 7]
N = 16: bit-reversed order [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15]
N =      8: matches np.fft.fft: True, passes = 3 (log2 N = 3)
N =   1024: matches np.fft.fft: True, passes = 10 (log2 N = 10)
N =  65536: matches np.fft.fft: True, passes = 16 (log2 N = 16)
```

For N = 8 the bit-reversed order is 0, 4, 2, 6, 1, 5, 3, 7: index 1 (001) goes to 4 (100), index 3 (011) to 6 (110). For N = 16 sample 1 (0001) appears at position 8 (1000) and sample 6 (0110) stays at 6, since 0110 reversed is 0110. After that reordering, log₂ N passes of butterflies produce the transform: 3 passes for N = 8, 10 for 1,024 and 16 for 65,536, each one a handful of whole-array operations. Real libraries such as FFTW add many refinements, including larger radices, cache-friendly ordering and code generated for each size, but they keep this structure.

::: challenge The bit-reversal permutation [easy]
Write `bit_reverse_order(N)` for N a power of two, returning a list whose entry n is the number obtained by writing n with log₂ N binary digits and reversing them.
```python starter
def bit_reverse_order(N):
    return list(range(N))[::-1]
```
```python solution
def bit_reverse_order(N):
    bits = N.bit_length() - 1
    return [int(format(n, f"0{bits}b")[::-1], 2) if bits > 0 else 0 for n in range(N)]
```
```python test
assert bit_reverse_order(8) == [0, 4, 2, 6, 1, 5, 3, 7], "N = 8: 001 becomes 100, and so on."
assert bit_reverse_order(4) == [0, 2, 1, 3], "N = 4: 01 becomes 10."
_p = bit_reverse_order(32)
assert sorted(_p) == list(range(32)) and all(_p[_p[n]] == n for n in range(32)), "Reversing the bits twice gives back the index."
"SUCCESS: You computed the bit-reversal permutation."
```
Hint: format(n, "03b") writes n with three binary digits; reverse the string with [::-1] and read it back with int(s, 2).
:::

## 3. Any length, even a prime

Radix 2 needs N to be a power of two, but the splitting idea works for any factor: a length 12 = 3 × 4 transform splits into transforms of lengths 3 and 4, and libraries handle lengths made of small primes efficiently. A large prime length cannot be split at all. **Bluestein's algorithm** gets round that with an algebraic identity. Since kn = (k² + n² − (k − n)²)/2, the DFT can be rewritten as a chirp multiplication, a convolution with a chirp, and another chirp multiplication, where a **chirp** is c_n = e^{−πin²/N}, a complex exponential whose frequency grows steadily. A convolution can be computed with power-of-two FFTs of any convenient length at least 2N − 1, as the previous lesson showed, so a prime-length DFT costs a few power-of-two FFTs, still O(N log N).

::: math
\[ X_k = \sum_n x_n\,e^{-2\pi i kn/N} = c_k\sum_n (x_n c_n)\,\overline{c_{k-n}}, \qquad c_n = e^{-\pi i n^2/N} \]
In code: implement Bluestein's algorithm with power-of-two FFTs of length M ≥ 2N − 1; check it against np.fft.fft for the prime lengths 97, 1,009 and 10,007; and compare the multiplication counts with the direct sum.
:::

Predict before running: for N = 10,007, what power of two M will Bluestein's algorithm use, and about how many times cheaper than the direct sum will it be?

```python type
def bluestein(x):
    x = np.asarray(x, dtype=complex)
    N = len(x)
    n = np.arange(N)
    c = np.exp(-1j * np.pi * ((n * n) % (2 * N)) / N)
    M = 1 << (2 * N - 1).bit_length()
    a = np.zeros(M, dtype=complex); a[:N] = x * c
    b = np.zeros(M, dtype=complex); b[:N] = np.conj(c); b[M - N + 1:] = np.conj(c[1:][::-1])
    conv = np.fft.ifft(np.fft.fft(a) * np.fft.fft(b))
    return c * conv[:N], M

rows = []
for N in (97, 1009, 10007):
    x = np.random.default_rng(N).normal(size=N)
    X, M = bluestein(x)
    cost = 3 * (M // 2) * int(math.log2(M)) + M + 3 * N
    rows.append({"N (prime)": N, "power of two M": M, "max error vs np.fft": f"{np.max(np.abs(X - np.fft.fft(x))):.1e}",
                 "multiplications, about": cost, "direct N^2": N * N, "saving": f"{N * N / cost:.0f}x"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 N (prime)  power of two M max error vs np.fft  multiplications, about  direct N^2 saving
        97             256             2.3e-14                    3619        9409     3x
      1009            2048             7.8e-14                   38867     1018081    26x
     10007           32768             2.8e-13                  800069   100140049   125x
```

Bluestein's algorithm reproduces NumPy's transform of every prime length to within 3 × 10⁻¹³, for transform values of size around √N, up to 100. It pads the convolution to the next power of two at least 2N − 1: 256 for N = 97, 2,048 for 1,009 and 32,768 for 10,007. Three FFTs of that size plus the chirp multiplications cost several times more than a power-of-two FFT of similar length would, but the saving over the direct sum is still large and grows with N: about 3 times for 97 samples, 26 for 1,009 and 125 for 10,007; the jump in M from 2,048 to 32,768 shows how the padding to a power of two can cost up to a factor of two. No length is slow for a good FFT library; NumPy uses the same idea for awkward lengths.

## 4. Accuracy: why the FFT is also more exact

Fewer operations also means less rounding. In the direct sum each output adds N terms, and the twiddle factors e^{−2πikn/N} are computed from the product kn, whose size grows to N², so the angle passed to the exponential loses accuracy. In the FFT each output is built in only log₂ N stages of butterflies, and the rounding errors grow roughly like log₂ N times the machine precision, against something closer to N for the direct sum.

A clean way to measure the error is the **round trip**: transform, transform back, and compare with the original, which needs no exact reference. Reducing kn modulo N before computing the angle repairs much of the direct sum's twiddle error, which shows where its error comes from.

::: math
\[ \text{FFT error} \approx \varepsilon\,O(\log N), \qquad \text{direct sum error} \approx \varepsilon\,O(N) \text{ (with unreduced angles)}, \qquad e^{-2\pi i kn/N} = e^{-2\pi i (kn \bmod N)/N} \]
In code: for N = 64 to 2,048, compute the relative round-trip error ‖x − ifft(fft(x))‖/‖x‖ with NumPy's FFT and with the direct DFT matrix built two ways, from the raw angles 2πkn/N and from angles reduced modulo N.
:::

Predict before running: as N grows from 64 to 2,048, which round-trip error will grow, and roughly how fast?

```python type
def dft_matrix_raw(N):
    k = np.arange(N, dtype=float)
    return np.exp(-2j * np.pi * np.outer(k, k) / N)

def dft_matrix_reduced(N):
    k = np.arange(N)
    return np.exp(-2j * np.pi * (np.outer(k, k) % N) / N)

rows = []
for N in (64, 256, 1024, 2048):
    x = np.random.default_rng(N + 1).normal(size=N) + 1j * np.random.default_rng(N + 2).normal(size=N)
    rel = lambda y: np.linalg.norm(y - x) / np.linalg.norm(x)
    Fr, Fd = dft_matrix_raw(N), dft_matrix_reduced(N)
    rows.append({"N": N, "FFT round trip": f"{rel(np.fft.ifft(np.fft.fft(x))):.1e}",
                 "direct, raw angles": f"{rel(Fr.conj().T @ (Fr @ x) / N):.1e}",
                 "direct, reduced angles": f"{rel(Fd.conj().T @ (Fd @ x) / N):.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
print(f"machine epsilon {np.finfo(float).eps:.1e}")
```

```output
   N FFT round trip direct, raw angles direct, reduced angles
  64        2.5e-16            9.1e-15                4.6e-16
 256        2.7e-16            3.5e-14                7.9e-16
1024        3.2e-16            1.5e-13                1.5e-15
2048        3.2e-16            2.9e-13                2.2e-15
machine epsilon 2.2e-16
```

NumPy's FFT round trip stays within a few times machine precision at every size, barely growing as N increases thirtyfold. The direct transform with raw angles is worse and deteriorates steadily with N: its angles 2πkn/N grow to about 2πN, and every doubling of the angle's size doubles its absolute rounding error, which passes straight into the twiddle factor. Reducing kn modulo N first keeps every angle below 2π and removes most of that growth, leaving the error of summing N terms. So the FFT is not only faster but also more accurate than the textbook formula, and in a hand-written DFT the angles should always be reduced.

## 5. The FFT in two dimensions: removing stripes

An image is a two-dimensional array, and its two-dimensional DFT is a one-dimensional FFT of every row followed by one of every column, so it is just as fast. Each point of the 2D spectrum stands for a plane wave across the image, a pattern of stripes with a given spacing and direction. A periodic disturbance, such as the stripes from electrical interference in a scanned or transmitted image, shows up as a pair of bright isolated points in the spectrum, symmetric about the centre. Setting those few points to zero, a **notch filter**, and transforming back removes the stripes while leaving the rest of the picture almost untouched, which no amount of blurring could do.

::: math
\[ X_{kl} = \sum_{m}\sum_{n} x_{mn}\,e^{-2\pi i (km/M + ln/N)}, \qquad \text{stripes } A\cos\!\big(2\pi(k_0 m/M + l_0 n/N)\big) \to \text{peaks at } \pm(k_0, l_0) \]
In code: build a 128 × 128 test image from smooth blobs and a little noise, add diagonal stripes, locate the two brightest points of its 2D spectrum away from the centre, zero a small neighbourhood around each, transform back, and compare the root-mean-square error against the clean image before and after, and against simple blurring.
:::

Predict before running: the stripes have amplitude 0.3. How much of the error will the notch filter remove?

```python type
from scipy import ndimage
Mi = 128
yy, xx = np.mgrid[0:Mi, 0:Mi]
rng = np.random.default_rng(5)
clean = np.zeros((Mi, Mi))
for _ in range(6):
    cy, cx, r, amp = rng.uniform(20, 108), rng.uniform(20, 108), rng.uniform(8, 25), rng.uniform(0.5, 1.0)
    clean += amp * np.exp(-((yy - cy)**2 + (xx - cx)**2) / (2 * r**2))
clean += 0.02 * rng.normal(size=(Mi, Mi))
stripes = 0.3 * np.cos(2 * np.pi * (10 * yy / Mi + 6 * xx / Mi))
dirty = clean + stripes

S = np.fft.fft2(dirty)
mag = np.abs(S)
freq = np.fft.fftfreq(Mi) * Mi
KY, KX = np.meshgrid(freq, freq, indexing="ij")
mag_masked = np.where(KY**2 + KX**2 > 4**2, mag, 0)
peaks = np.argsort(mag_masked.ravel())[-2:]
print("bright spectral points (row frequency, column frequency):", [(int(freq[p // Mi]), int(freq[p % Mi])) for p in peaks])
notched = S.copy()
for p in peaks:
    i, j = divmod(p, Mi)
    notched[np.ix_([(i + d) % Mi for d in (-1, 0, 1)], [(j + d) % Mi for d in (-1, 0, 1)])] = 0
restored = np.fft.ifft2(notched).real
blurred = ndimage.gaussian_filter(dirty, 2.0)
rms = lambda a: math.sqrt(np.mean((a - clean)**2))
print(f"RMS error against the clean image: striped {rms(dirty):.4f}, blurred {rms(blurred):.4f}, notch filtered {rms(restored):.4f}")
print(f"spectrum values removed: {2 * 9} of {Mi * Mi}")
fig, ax = plt.subplots(1, 4, figsize=(12, 3.2))
for a_, img, title in zip(ax, (dirty, np.log1p(np.fft.fftshift(mag)), restored, blurred), ("striped image", "log spectrum (centred)", "notch filtered", "blurred")):
    a_.imshow(img, cmap="gray"); a_.set_title(title); a_.axis("off")
plt.tight_layout(); plt.show()
```

```output
bright spectral points (row frequency, column frequency): [(10, 6), (-10, -6)]
RMS error against the clean image: striped 0.2121, blurred 0.1139, notch filtered 0.0006
spectrum values removed: 18 of 16384
```

The spectrum shows the stripes as two bright points at frequencies (10, 6) and (−10, −6), exactly the plane wave that was added, standing far above everything else away from the centre. Zeroing 18 of the 16,384 spectrum values removes the stripes almost completely: the RMS error falls from 0.21 to 0.0006, more than 300 times smaller. The tiny remainder is the part of the clean picture and its noise that happened to lie at the 18 removed frequencies. Blurring is much worse, with an error of 0.11: it halves the stripes and smears the blobs and the noise at the same time. The notch works because the stripes and the picture live in different places in frequency, and the FFT makes that separation cheap. The same idea removes mains hum from audio and periodic vibration from measurements, and the next lessons on sampling, windowing and filters build on it.

## Reference: the fast Fourier transform

- Radix 2: X_k = E_k + ω^kO_k, X_{k+N/2} = E_k − ω^kO_k; (N/2)log₂ N multiplications; saving 2N/log₂ N.
- Iterative form: bit-reversal permutation, then log₂ N in-place butterfly passes.
- Any length: mixed radix for small factors; Bluestein's chirp trick turns a prime-length DFT into a power-of-two convolution.
- Accuracy: FFT rounding error grows like log N; reduce kn mod N in any hand-written DFT.
- 2D FFT: rows then columns; periodic image noise is a pair of spectral peaks; a notch filter removes it.

As a transfer task, write a radix-3 FFT for lengths that are powers of three, deriving its butterfly from the three residues of n modulo 3, and count its multiplications. Then use the 2D FFT to blur an image by multiplying its spectrum by a Gaussian, and check that the result matches a direct Gaussian filter. The next lesson asks how fast a signal must be sampled to be recovered exactly: sampling theory and reconstruction.
