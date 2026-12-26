# The discrete Fourier transform

A computer never sees a continuous signal. It sees N numbers, samples taken at equal intervals, and the only Fourier transform it can compute is one built from those N numbers. The **discrete Fourier transform** (DFT) turns N samples into N complex numbers, one for each of N equally spaced frequencies, and turns them back again without losing anything. It is the transform that every spectrum analyser, audio codec, image format and scientific code actually computes.

The spectrum lesson used the DFT to find peaks in vibration data, and saw resolution, leakage and aliasing. This lesson looks at the DFT itself as a mathematical object. It writes the DFT as a matrix and finds its remarkable structure; shows how to use it correctly to approximate the continuous Fourier transform of the previous lesson, a step that trips up many programmers; studies circular convolution, the DFT's version of the convolution theorem, and its wrap-around trap; estimates a frequency far more precisely than the spacing of the DFT's frequencies; and multiplies thousand-digit integers with it.

Prerequisites: [the Fourier transform](#/notebook-lab?lesson=math-the-fourier-transform), [seeing frequencies](#/notebook-lab?lesson=math-seeing-frequencies), [roots of complex numbers](#/notebook-lab?lesson=math-roots-of-unity) and [eigenvalues](#/notebook-lab?lesson=math-eigenvalues). Run the demos in order: the first one imports the libraries the rest use.

## 1. The DFT as a matrix

The DFT of a vector x of length N is X_k = Σₙ xₙ ω^{kn} with ω = e^{−2πi/N}, a primitive N-th root of unity. That is a matrix–vector product, X = Fx, with the **DFT matrix** F_{kn} = ω^{kn}. Its columns are sampled complex exponentials of frequencies 0, 1, …, N − 1 cycles per record, and they are orthogonal: the inner product of two different columns is a sum of roots of unity, which is zero. Each column has squared length N, so F*F = NI, and the inverse transform is just the conjugate matrix divided by N.

So U = F/√N is a **unitary** matrix: it preserves lengths, which is Parseval's theorem for the DFT, and it is a rotation of complex N-dimensional space. More is true. Applying the DFT twice reverses the order of the samples, x₀, x_{N−1}, …, x₁, and applying it four times gives back the original exactly: U⁴ = I. So every eigenvalue λ of U satisfies λ⁴ = 1, which leaves only 1, −i, −1 and i.

::: math
\[ X_k = \sum_{n=0}^{N-1} x_n\,\omega^{kn}, \quad \omega = e^{-2\pi i/N}, \qquad F^*F = NI, \quad x = \tfrac1N F^*X, \qquad U = F/\sqrt N: \; U^4 = I \]
In code: build F for N = 8, check that F x matches np.fft.fft, that F*F = NI and that the inverse recovers x; check Parseval for the unitary version; show that applying the DFT twice reverses the order; then compute the eigenvalues of U for N = 16 and N = 64 and count how many are 1, −i, −1 and i.
:::

Predict before running: for N = 16, how will the 16 eigenvalues of U be shared among 1, −i, −1 and i?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

def dft_mat(N):
    k = np.arange(N)
    return np.exp(-2j * np.pi * np.outer(k, k) / N)

N = 8
F = dft_mat(N)
x = np.random.default_rng(0).normal(size=N)
X = F @ x
print("F x matches np.fft.fft:", np.allclose(X, np.fft.fft(x)))
print("F* F = N I:", np.allclose(F.conj().T @ F, N * np.eye(N)))
print("inverse (F* X)/N recovers x:", np.allclose(F.conj().T @ X / N, x))
print(f"Parseval: |x|^2 = {np.sum(x**2):.6f}, |X|^2 / N = {np.sum(np.abs(X)**2) / N:.6f}")
xx = np.arange(N, dtype=float)
print("DFT applied twice, divided by N:", np.round((F @ F @ xx).real / N, 6))

for N in (16, 64):
    U = dft_mat(N) / math.sqrt(N)
    print(f"\nN = {N}: U^4 = I: {np.allclose(np.linalg.matrix_power(U, 4), np.eye(N))}")
    lam = np.linalg.eigvals(U)
    counts = {name: int(np.sum(np.abs(lam - val) < 1e-6)) for name, val in (("1", 1), ("-i", -1j), ("-1", -1), ("i", 1j))}
    print("  eigenvalue counts:", counts)
```

```output
F x matches np.fft.fft: True
F* F = N I: True
inverse (F* X)/N recovers x: True
Parseval: |x|^2 = 3.469476, |X|^2 / N = 3.469476
DFT applied twice, divided by N: [-0.  7.  6.  5.  4.  3.  2.  1.]

N = 16: U^4 = I: True
  eigenvalue counts: {'1': 5, '-i': 4, '-1': 4, 'i': 3}

N = 64: U^4 = I: True
  eigenvalue counts: {'1': 17, '-i': 16, '-1': 16, 'i': 15}
```

The matrix product agrees with NumPy's FFT, the columns are orthogonal with squared length N, and the conjugate transpose divided by N inverts the transform exactly. Parseval holds in the form ‖x‖² = ‖X‖²/N. Applying the DFT twice turns 0, 1, …, 7 into 0, 7, 6, …, 1: the time reversal, because the DFT of a DFT replaces e^{−2πikn/N} by e^{−2πi(−k)n/N} in effect. Four applications give back the original, and the eigenvalues are only the four fourth roots of unity, shared out almost equally: for N = 16, five eigenvalues equal 1, four each equal −i and −1, and three equal i. For N = 64 the shares are 17, 16, 16 and 15, following the same pattern of counts close to N/4. The eigenvectors of U with eigenvalue 1 include the discrete analogues of the Gaussian, the function the previous lesson found to be its own transform.

::: challenge The DFT matrix [easy]
Write `dft_matrix(N)` returning the N × N complex matrix with entries e^{−2πikn/N} for row k and column n, so that `dft_matrix(N) @ x` equals `np.fft.fft(x)`.
```python starter
def dft_matrix(N):
    k = np.arange(N)
    return np.exp(2j * np.pi * np.outer(k, k) / N)
```
```python solution
def dft_matrix(N):
    k = np.arange(N)
    return np.exp(-2j * np.pi * np.outer(k, k) / N)
```
```python test
_x = np.random.default_rng(11).normal(size=12) + 1j * np.random.default_rng(12).normal(size=12)
assert np.allclose(dft_matrix(12) @ _x, np.fft.fft(_x)), "The product must match np.fft.fft."
assert np.allclose(dft_matrix(5).conj().T @ dft_matrix(5), 5 * np.eye(5)), "Columns are orthogonal with squared length N."
"SUCCESS: You built the DFT matrix."
```
Hint: The forward transform uses ω = e^{−2πi/N}, with a minus sign; the plus sign gives N times the inverse.
:::

## 2. Approximating the continuous transform

The DFT knows nothing of time or frequency: it maps N numbers to N numbers. To use it for the continuous transform X(f) = ∫x(t)e^{−2πift}dt, you must supply the physics. Sample x at tₙ = t₀ + n·Δt. The integral becomes a sum, and comparing it with the DFT shows three corrections. Multiply by Δt, the width of each slice. The DFT's index k corresponds to frequency f_k = k/(NΔt), and indices above N/2 stand for negative frequencies, which np.fft.fftfreq lists for you. And because the grid starts at t₀ rather than at 0, multiply by the phase factor e^{−2πif_k t₀}.

Forgetting the phase factor is the classic mistake. For a grid symmetric about 0, t₀ = −NΔt/2, and the factor becomes (−1)^k: the spectrum comes out with alternating signs, which looks like nonsense until you know why.

::: math
\[ X(f_k) \approx \Delta t\,e^{-2\pi i f_k t_0}\sum_{n=0}^{N-1} x(t_0 + n\Delta t)\,e^{-2\pi i k n/N}, \qquad f_k = \frac{k}{N\Delta t}, \quad t_0 = -\tfrac{N}{2}\Delta t \Rightarrow e^{-2\pi i f_k t_0} = (-1)^k \]
In code: sample e^{−πt²} on 256 points from −8 to 8, compute its transform with the FFT with and without the phase correction, and compare with the exact transform e^{−πf²}; repeat for the shifted Gaussian e^{−π(t − 1)²} and for the two-sided exponential e^{−|t|}.
:::

Predict before running: without the phase factor, what will the real parts of the first few FFT values look like?

```python type
Nt, dt = 256, 1 / 16
t0 = -Nt / 2 * dt
tn = t0 + np.arange(Nt) * dt
fk = np.fft.fftfreq(Nt, dt)

def continuous_ft(samples):
    return dt * np.exp(-2j * np.pi * fk * t0) * np.fft.fft(samples)

g = np.exp(-np.pi * tn**2)
naive = dt * np.fft.fft(g)
print("naive dt * fft, real parts k = 0..5:", np.round(naive[:6].real, 4))
print("exact exp(-pi f^2) at f_k, k = 0..5:  ", np.round(np.exp(-np.pi * fk[:6]**2), 4))
rows = []
cases = {
    "Gaussian": (g, np.exp(-np.pi * fk**2)),
    "Gaussian shifted by 1": (np.exp(-np.pi * (tn - 1)**2), np.exp(-2j * np.pi * fk) * np.exp(-np.pi * fk**2)),
    "two-sided exponential": (np.exp(-np.abs(tn)), 2 / (1 + 4 * np.pi**2 * fk**2)),
}
for name, (samples, exact) in cases.items():
    rows.append({"signal": name, "error without phase factor": f"{np.max(np.abs(dt * np.fft.fft(samples) - exact)):.1e}",
                 "error with phase factor": f"{np.max(np.abs(continuous_ft(samples) - exact)):.1e}"})
print(pd.DataFrame(rows).to_string(index=False))
print(f"frequency spacing 1/(N dt) = {1 / (Nt * dt):.4f}, highest frequency {fk.max():.4f}, lowest {fk.min():.4f}")
```

```output
naive dt * fft, real parts k = 0..5: [ 1.     -0.9878  0.9521 -0.8954  0.8217 -0.7358]
exact exp(-pi f^2) at f_k, k = 0..5:   [1.     0.9878 0.9521 0.8954 0.8217 0.7358]
               signal error without phase factor error with phase factor
             Gaussian                    2.0e+00                 1.1e-15
Gaussian shifted by 1                    2.0e+00                 1.3e-15
two-sided exponential                    3.5e+00                 1.2e-03
frequency spacing 1/(N dt) = 0.0625, highest frequency 7.9375, lowest -8.0000
```

Without the phase factor the values alternate in sign, 1, −0.99, 0.95, −0.90, …, while the true transform is positive everywhere: the factor (−1)^k is exactly what is missing. With it, the Gaussian's transform is right to rounding level, 10⁻¹⁶, because a smooth function that has decayed to nothing at the edges of the grid is integrated spectrally accurately, as in the Fourier series lesson. The shifted Gaussian is just as accurate, with its phase turning correctly. The two-sided exponential is accurate only to about 10⁻³, from its cusp at t = 0. The frequency grid runs from −8 to just below 8 in steps of 1/16: the total time span 16 sets the frequency spacing, and the time step 1/16 sets the highest frequency. Refining one domain always means extending the other.

## 3. Circular convolution and its trap

The convolution theorem says that the transform of a convolution is the product of the transforms. For the DFT the convolution is **circular**: indices wrap around modulo N, as if both sequences repeated forever. Multiplying two DFTs and transforming back computes (a ⊛ b)ₙ = Σₘ aₘ b_{(n−m) mod N}, not the ordinary linear convolution that filtering and polynomial multiplication need. The two agree only if the result fits inside N samples without wrapping. The linear convolution of sequences of lengths L and M has length L + M − 1, so padding both with zeros to at least that length makes the circular result equal the linear one.

Why use the DFT for convolution at all? A direct convolution of two length-N sequences costs N² multiplications. With the FFT, which the next lesson builds, the transforms cost about N log₂ N each, so for long sequences the detour through frequency is enormously cheaper.

::: math
\[ (a \circledast b)_n = \sum_{m=0}^{N-1} a_m\,b_{(n - m) \bmod N} \;\leftrightarrow\; A_k B_k, \qquad \text{linear} = \text{circular if } N \ge L + M - 1 \]
In code: convolve two length-8 sequences linearly with np.convolve, circularly by a direct loop, and through the DFT without and with zero-padding to 15; show where the wrap-around lands; then compare the multiplication counts of direct and FFT convolution for several lengths.
:::

Predict before running: in the unpadded circular convolution, which entries of the linear result end up added into which?

```python type
a = np.array([1.0, 2, 3, 4, 0, 0, 0, 0])
b = np.array([1.0, 1, 1, 0, 0, 0, 0, 0])
linear = np.convolve(a, b)
circ_loop = np.array([sum(a[m] * b[(n - m) % 8] for m in range(8)) for n in range(8)])
circ_dft = np.fft.ifft(np.fft.fft(a) * np.fft.fft(b)).real
print("linear convolution (length 15):", linear)
print("circular, direct loop (length 8):", np.round(circ_loop, 6))
print("circular, via DFT:              ", np.round(circ_dft, 6))

a2 = np.array([1.0, 2, 3, 4, 5, 6, 7, 8])
b2 = np.array([1.0, 0, 0, 0, 0, 0, 0, 1])
lin2 = np.convolve(a2, b2)
circ2 = np.fft.ifft(np.fft.fft(a2) * np.fft.fft(b2)).real
padded = np.fft.ifft(np.fft.fft(a2, 15) * np.fft.fft(b2, 15)).real
print("\nlonger sequences: linear      ", lin2)
print("circular, N = 8:              ", np.round(circ2, 6))
print("linear part n and n + 8 summed:", lin2[:8] + np.append(lin2[8:], 0))
print("padded to 15, equals linear:", np.allclose(padded, lin2))

rows = []
for L in (64, 1024, 65536, 2**20):
    Np = 2 * L
    rows.append({"length": L, "direct multiplications L^2": f"{L * L:.2e}",
                 "FFT route about 3 (2L) log2(2L) + 2L": f"{3 * Np * math.log2(Np) + Np:.2e}",
                 "ratio": round(L * L / (3 * Np * math.log2(Np) + Np), 1)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
linear convolution (length 15): [1. 3. 6. 9. 7. 4. 0. 0. 0. 0. 0. 0. 0. 0. 0.]
circular, direct loop (length 8): [1. 3. 6. 9. 7. 4. 0. 0.]
circular, via DFT:               [1. 3. 6. 9. 7. 4. 0. 0.]

longer sequences: linear       [1. 2. 3. 4. 5. 6. 7. 9. 2. 3. 4. 5. 6. 7. 8.]
circular, N = 8:               [ 3.  5.  7.  9. 11. 13. 15.  9.]
linear part n and n + 8 summed: [ 3.  5.  7.  9. 11. 13. 15.  9.]
padded to 15, equals linear: True
 length direct multiplications L^2 FFT route about 3 (2L) log2(2L) + 2L  ratio
     64                   4.10e+03                             2.82e+03    1.5
   1024                   1.05e+06                             6.96e+04   15.1
  65536                   4.29e+09                             6.82e+06  630.2
1048576                   1.10e+12                             1.34e+08 8192.0
```

For the first pair the linear result, of length 6 plus trailing zeros, fits inside 8 samples, so the circular convolution happens to equal it. The second pair shows the trap. Their linear convolution has length 15, and the circular one of length 8 adds entry n + 8 onto entry n: the printed sums of the linear result folded back match the circular result exactly. Padding both sequences to 15 removes the wrap-around and reproduces the linear convolution. The counts show why the effort is worthwhile: for sequences of 1,024 samples the FFT route needs about 15 times fewer multiplications, and for a million samples about 8,000 times fewer, the difference between a second and a few hours.

::: challenge Circular convolution [medium]
Write `circular_convolve(a, b)` for two arrays of the same length N, returning the length-N array with entries Σₘ aₘ b_{(n − m) mod N}, computed directly with indices (not with the FFT).
```python starter
def circular_convolve(a, b):
    N = len(a)
    return np.convolve(a, b)[:N]
```
```python solution
def circular_convolve(a, b):
    N = len(a)
    out = np.zeros(N, dtype=np.result_type(a, b))
    for n in range(N):
        for m in range(N):
            out[n] += a[m] * b[(n - m) % N]
    return out
```
```python test
_a = np.random.default_rng(21).normal(size=10)
_b = np.random.default_rng(22).normal(size=10)
assert np.allclose(circular_convolve(_a, _b), np.fft.ifft(np.fft.fft(_a) * np.fft.fft(_b)).real), "Must match the DFT product."
assert np.allclose(circular_convolve(np.array([0.0, 0, 0, 1]), np.array([1.0, 2, 0, 0])), [2, 0, 0, 1]), "A shift by 3 wraps the 2 round to the front."
"SUCCESS: You computed a circular convolution."
```
Hint: The index of b is (n − m) mod N; Python's % already returns a value between 0 and N − 1 for negative n − m.
:::

## 4. Finding a frequency between the bins

The DFT's frequencies are spaced fs/N apart, so a 1-second record at any sampling rate has bins 1 Hz apart. That limits how well two close tones can be separated, as the spectrum lesson showed. It does not limit how precisely a single tone's frequency can be measured. The DFT values near a peak follow a known shape, and that shape can be used to locate the true peak between bins.

**Zero-padding**, appending zeros before the transform, evaluates the same underlying spectrum on a finer grid of frequencies, so the peak can be read more precisely. It adds no information: two tones closer than the resolution still merge. Fitting a parabola through the logarithm of the three largest values of a windowed spectrum is a cheap and accurate refinement. Best of all is to maximise the spectrum's size as a continuous function of frequency, which for a single tone in white noise is the most accurate estimate possible from the data.

::: math
\[ X(f) = \sum_n x_n e^{-2\pi i f n/f_s} \text{ (any real } f), \qquad \hat f = \arg\max_f |X(f)|, \qquad \text{parabolic: } \delta = \frac{\tfrac12(\ell_{-1} - \ell_{+1})}{\ell_{-1} - 2\ell_0 + \ell_{+1}},\; \ell = \ln|X| \]
In code: sample a 50.3 Hz tone with noise for 1 s at 1,000 Hz; estimate its frequency from the largest bin, from a 16 times zero-padded spectrum, by a parabola through the logarithm of a Hann-windowed spectrum, and by maximising |X(f)| with a bounded scalar search; then zero-pad a record containing two tones 0.5 Hz apart and count its peaks.
:::

Predict before running: with bins 1 Hz apart, how close to 50.3 Hz can the best method get?

```python type
from scipy.optimize import minimize_scalar
fs, Nr = 1000, 1000
tr = np.arange(Nr) / fs
rng = np.random.default_rng(3)
xr = np.sin(2 * np.pi * 50.3 * tr + 0.4) + 0.5 * rng.normal(size=Nr)

spec = np.abs(np.fft.rfft(xr))
k0 = int(np.argmax(spec))
f_bin = k0 * fs / Nr
pad = 16
spec_pad = np.abs(np.fft.rfft(xr, pad * Nr))
f_pad = np.argmax(spec_pad) * fs / (pad * Nr)
w = np.hanning(Nr)
lw = np.log(np.abs(np.fft.rfft(xr * w)))
kw = int(np.argmax(lw))
delta = 0.5 * (lw[kw - 1] - lw[kw + 1]) / (lw[kw - 1] - 2 * lw[kw] + lw[kw + 1])
f_par = (kw + delta) * fs / Nr
neg_size = lambda f: -abs(np.sum(xr * np.exp(-2j * np.pi * f * tr)))
f_max = minimize_scalar(neg_size, bounds=(f_bin - 1, f_bin + 1), method="bounded", options={"xatol": 1e-8}).x
rows = [{"method": m, "estimate (Hz)": round(v, 4), "error (Hz)": f"{abs(v - 50.3):.1e}"}
        for m, v in (("largest bin", f_bin), ("16x zero-padding", f_pad), ("parabola on log Hann spectrum", f_par), ("maximise |X(f)|", f_max))]
print(pd.DataFrame(rows).to_string(index=False))

two = np.sin(2 * np.pi * 50.0 * tr) + np.sin(2 * np.pi * 50.5 * tr)
sp2 = np.abs(np.fft.rfft(two, pad * Nr))
f2 = np.arange(sp2.size) * fs / (pad * Nr)
band = (f2 > 45) & (f2 < 56)
s = sp2[band]
n_peaks = int(np.sum((s[1:-1] > s[:-2]) & (s[1:-1] > s[2:]) & (s[1:-1] > 0.5 * s.max())))
print(f"\ntwo tones at 50.0 and 50.5 Hz, 1 s record, zero-padded 16x: {n_peaks} peak(s) above half the maximum, "
      f"at {f2[band][1:-1][(s[1:-1] > s[:-2]) & (s[1:-1] > s[2:]) & (s[1:-1] > 0.5 * s.max())].round(3)} Hz")
```

```output
                       method  estimate (Hz) error (Hz)
                  largest bin        50.0000    3.0e-01
             16x zero-padding        50.3125    1.3e-02
parabola on log Hann spectrum        50.3510    5.1e-02
              maximise |X(f)|        50.3107    1.1e-02

two tones at 50.0 and 50.5 Hz, 1 s record, zero-padded 16x: 1 peak(s) above half the maximum, at [50.25] Hz
```

The largest bin can only say 50 Hz, an error of 0.3 Hz. Zero-padding narrows the grid to 1/16 Hz and reads the peak at 50.3125, within 0.013 Hz. The parabola through the logarithm of the windowed spectrum costs almost nothing and lands at 50.351, an error of 0.05 Hz: much better than the bin, but biased, because the Hann window's peak is only approximately a parabola on a log scale. Maximising |X(f)| directly does best, 50.311 Hz, an error of 0.011 Hz, about a hundredth of the bin spacing; what remains is set by the noise, not by the grid. The two-tone record shows the limit of zero-padding: the padded spectrum is smooth and finely sampled, but the tones 0.5 Hz apart still produce a single peak between them, because the record is only 1 s long. Precision for one tone and resolution between two are different questions: the first is limited by noise, the second only by the length of the record.

## 5. Multiplying huge numbers

Multiplying two polynomials means convolving their coefficient lists: the coefficient of xⁿ in the product collects every product of coefficients whose powers add to n. An integer written in decimal is a polynomial in 10 evaluated at x = 10, so multiplying integers is convolving their digit lists and then carrying. With the DFT, the convolution takes about N log N operations instead of N², and this is how computer algebra systems multiply numbers with millions of digits, how π has been computed to trillions of digits, and the idea behind the fastest known multiplication algorithms.

The convolution must be linear, so the digit lists are padded to at least the sum of their lengths. The result of a floating-point DFT is not exactly whole, so each entry is rounded to the nearest whole number before carrying. That rounding is safe as long as the floating-point error stays well below 0.5, which holds comfortably for numbers with thousands of digits.

::: math
\[ a = \sum_i a_i 10^i, \; b = \sum_j b_j 10^j \;\Rightarrow\; ab = \sum_n \Big(\sum_{i+j=n} a_i b_j\Big)10^n = \sum_n (a * b)_n\,10^n \]
In code: multiply two random 2,000-digit integers by convolving their digit lists with the DFT, padding, rounding and carrying; compare with Python's exact integer product; report the largest distance of any convolution entry from a whole number; and show what goes wrong without padding.
:::

Predict before running: without padding, will the answer be slightly wrong or completely wrong?

```python type
rng = np.random.default_rng(42)
def random_int(digits):
    d = rng.integers(0, 10, digits)
    d[0] = rng.integers(1, 10)
    return int("".join(map(str, d)))

def fft_multiply(p, q, pad=True):
    da = np.array([int(c) for c in str(p)[::-1]], dtype=float)
    db = np.array([int(c) for c in str(q)[::-1]], dtype=float)
    n = len(da) + len(db) - 1 if pad else max(len(da), len(db))
    conv = np.fft.irfft(np.fft.rfft(da, n) * np.fft.rfft(db, n), n)
    rounded = np.rint(conv).astype(np.int64)
    worst = float(np.max(np.abs(conv - rounded)))
    digits, carry = [], 0
    for v in rounded:
        carry += int(v)
        digits.append(carry % 10)
        carry //= 10
    while carry:
        digits.append(carry % 10)
        carry //= 10
    return int("".join(map(str, digits[::-1]))), worst

p, q = random_int(2000), random_int(2000)
exact = p * q
prod, worst = fft_multiply(p, q)
print(f"product has {len(str(exact))} digits; DFT product equals Python's exact product: {prod == exact}")
print(f"largest distance of a convolution entry from a whole number: {worst:.1e}")
print(f"first 30 digits: {str(prod)[:30]}")
wrong, _ = fft_multiply(p, q, pad=False)
same = sum(1 for u, v in zip(str(wrong)[::-1], str(exact)[::-1]) if u == v)
print(f"\nwithout padding: {len(str(wrong))} digits instead of {len(str(exact))}; equal to the exact product: {wrong == exact}")
print(f"  last digits agree up to position {next(i for i, (u, v) in enumerate(zip(str(wrong)[::-1], str(exact)[::-1])) if u != v)}")
```

```output
product has 4000 digits; DFT product equals Python's exact product: True
largest distance of a convolution entry from a whole number: 2.2e-11
first 30 digits: 731583622307617801554653404332

without padding: 2004 digits instead of 4000; equal to the exact product: False
  last digits agree up to position 0
```

The DFT product matches Python's exact integer product in all of its digits, and no convolution entry was further than a tiny fraction from a whole number, so rounding was never in doubt. The digit sums before carrying can reach several tens of thousands, but double precision represents them to about 10⁻¹¹, far inside the margin of 0.5. Without padding the result is completely wrong: the high half of the convolution wraps round and is added onto the low half, so the answer has only about half the digits, and not even its last digit is right, because the wrapped high half lands on the lowest positions first. Every application of fast convolution, from multiplying numbers to filtering audio, must pad first.

## Reference: the discrete Fourier transform

- X = Fx with F_{kn} = e^{−2πikn/N}; F*F = NI; inverse x = F*X/N; U = F/√N is unitary with U⁴ = I and eigenvalues in {1, −i, −1, i}.
- Approximating X(f): multiply by Δt and by e^{−2πif_k t₀}; f_k = k/(NΔt) from np.fft.fftfreq; a symmetric grid gives the factor (−1)^k.
- DFT products give circular convolution; pad to L + M − 1 for linear convolution; the FFT route costs O(N log N).
- Zero-padding interpolates the spectrum but adds no resolution; parabolic interpolation or maximising |X(f)| locates one tone far inside a bin.
- Integer multiplication = convolution of digit lists + carrying; pad, round, carry.

As a transfer task, use the DFT to multiply two polynomials of degree 500 with random integer coefficients and check the product at a few values of x; then estimate the frequency of a recorded tuning fork or a synthetic 440.7 Hz tone from a 0.1 s record by maximising |X(f)|, and compare the error with the bin spacing of 10 Hz. The next lesson shows how the DFT is computed in N log N operations: the fast Fourier transform.
