# Phasors and AC circuits

The mains supply in a wall socket is a voltage that swings back and forth fifty or sixty times a second. Put a motor, a lamp and a capacitor on it, and each draws a current that also swings at that rate, but shifted in time: some peak early, some late. Working out the total current with sines and cosines means pages of angle-sum identities. Electrical engineers do it with complex numbers instead, in a few lines, using rotating arrows called **phasors**.

The idea comes straight from [Euler's formula](#/notebook-lab?lesson=math-eulers-formula): a wave A cos(ωt + φ) is the real part of A e^{iφ} e^{iωt}. Every wave in a circuit shares the factor e^{iωt}, so you can drop it and work with the complex number A e^{iφ} alone. This lesson shows why adding waves becomes adding complex numbers, why differentiating becomes multiplying by iω, and how that turns capacitors and inductors into "complex resistors".

Prerequisites: [Euler's formula](#/notebook-lab?lesson=math-eulers-formula), [waves: amplitude, frequency and phase](#/notebook-lab?lesson=math-waves-amplitude-frequency-phase) and [the complex plane and polar form](#/notebook-lab?lesson=math-the-complex-plane). Run the demos in order: the first one imports the libraries the rest use.

## 1. A wave is the shadow of a rotating arrow

Picture an arrow of length A, starting at angle φ and spinning anticlockwise at ω radians per second. At time t it points at angle ωt + φ, so as a complex number it is A e^{i(ωt + φ)}. Its shadow on the real axis, the real part, is A cos(ωt + φ), the wave from [waves: amplitude, frequency and phase](#/notebook-lab?lesson=math-waves-amplitude-frequency-phase). So every sinusoid is the real part of a rotating complex number.

Split that rotating number by the exponent rule: A e^{iφ} · e^{iωt}. The second factor is the spinning, identical for every wave at the same frequency. The first factor, A e^{iφ}, is a fixed complex number holding the wave's amplitude (its modulus) and phase (its argument). That fixed number is the **phasor**. Mains electricity in Europe is 230 V **RMS** (root mean square, the effective value) at 50 Hz, so its peak is 230√2 ≈ 325 V and ω = 2π × 50 ≈ 314 rad/s.

::: math
\[ v(t) = V_m\cos(\omega t + \varphi) = \operatorname{Re}\!\big(\mathbf{V}\,e^{i\omega t}\big), \qquad \mathbf{V} = V_m\,e^{i\varphi}, \qquad \omega = 2\pi f \]
- $V_m$: peak voltage (V); $\varphi$: phase (radians); $f$: frequency (Hz); $\mathbf{V}$: the phasor, a complex number.
- RMS value $= V_m/\sqrt2$ for a sinusoid; that is the 230 V printed on equipment.
In code: build the mains voltage from its phasor, check it against the cosine formula, and plot the wave with the rotating arrow's shadow.
:::

Predict before running: a phasor of 325 V at angle −90°. At t = 0, is the voltage zero, at its peak, or somewhere between? Is it rising or falling?

```python type
import math
import cmath
import numpy as np
import matplotlib.pyplot as plt

f = 50.0
w = 2 * math.pi * f
Vm = 230 * math.sqrt(2)
for phase_deg in [0, -90]:
    V = cmath.rect(Vm, math.radians(phase_deg))
    t = np.linspace(0, 0.04, 801)
    from_phasor = np.real(V * np.exp(1j * w * t))
    from_cos = Vm * np.cos(w * t + math.radians(phase_deg))
    print(f"phasor {V:.2f}: v(0) = {from_phasor[0]:.2f} V, max difference from the cosine formula {np.max(np.abs(from_phasor - from_cos)):.1e}")
fig, ax = plt.subplots(figsize=(7, 3.2))
ax.plot(t * 1000, from_cos, label="phasor 325 V at -90 deg")
ax.plot(t * 1000, Vm * np.cos(w * t), "--", label="phasor 325 V at 0 deg")
ax.set(xlabel="time (ms)", ylabel="voltage (V)", title="Two 50 Hz waves: the phase angle shifts the wave in time")
ax.legend(loc="upper right")
fig.tight_layout()
plt.show()
```

```output
phasor 325.27+0.00j: v(0) = 325.27 V, max difference from the cosine formula 0.0e+00
phasor 0.00-325.27j: v(0) = 0.00 V, max difference from the cosine formula 5.7e-14
```

The 0° phasor starts at its peak, 325.27 V. The −90° phasor starts at zero and is rising: cos(ωt − 90°) = sin ωt. The phasor recipe and the cosine formula agree to rounding error. In the plot, the −90° wave reaches each peak 5 ms later, a quarter of the 20 ms period, which is what a phase of −90° means: it **lags** by a quarter cycle.

## 2. Adding waves is adding phasors

Two currents at the same frequency flow into one wire: i₁ = 10 cos(ωt) A and i₂ = 6 cos(ωt + 60°) A. The total is their sum, but that sum is not 16 A peak, because the peaks happen at different times. With phasors: I₁ = 10, I₂ = 6e^{i60°}. Since Re(I₁e^{iωt}) + Re(I₂e^{iωt}) = Re((I₁ + I₂)e^{iωt}), the sum of the waves is the wave whose phasor is I₁ + I₂. Add the complex numbers, read off the modulus and the angle, and you have the total current's peak and phase.

This works only because both waves share the same e^{iωt}. Waves at different frequencies do not combine into a single sinusoid, and their phasors must not be added. In a power network everything runs at one frequency, which is why phasors are the everyday language of electrical engineering.

::: math
\[ A_1\cos(\omega t + \varphi_1) + A_2\cos(\omega t + \varphi_2) = \operatorname{Re}\!\big((A_1e^{i\varphi_1} + A_2e^{i\varphi_2})\,e^{i\omega t}\big) \]
- The sum is one sinusoid at the same frequency, with amplitude $|A_1e^{i\varphi_1} + A_2e^{i\varphi_2}|$ and phase equal to its argument.
In code: add the two currents as phasors, then check the result by adding the two waves sample by sample.
:::

Predict before running: the total's peak lies between 10 − 6 = 4 A and 10 + 6 = 16 A. Is it nearer 16 or nearer 4?

```python type
I1 = cmath.rect(10, 0)
I2 = cmath.rect(6, math.radians(60))
I = I1 + I2
print(f"total phasor {I:.4f}: peak {abs(I):.4f} A at {math.degrees(cmath.phase(I)):.4f} deg")
t = np.linspace(0, 0.02, 20001)
waves = 10 * np.cos(w * t) + 6 * np.cos(w * t + math.radians(60))
print(f"sampled sum: largest value {waves.max():.4f} A")
predicted = abs(I) * np.cos(w * t + cmath.phase(I))
print(f"largest difference between sampled sum and the phasor's wave: {np.max(np.abs(waves - predicted)):.1e}")
```

```output
total phasor 13.0000+5.1962j: peak 14.0000 A at 21.7868 deg
sampled sum: largest value 14.0000 A
largest difference between sampled sum and the phasor's wave: 5.3e-15
```

The total peak is 14 A, at a phase of about 21.8°. That is nearer 16 A than 4 A, because 60° apart is still mostly in step. Adding the waves at twenty thousand points finds the same peak, and the whole wave matches the phasor's prediction to rounding error. One complex addition replaced the angle-sum identity.

::: challenge Add waves with phasors [easy]
Write `add_waves(waves)` where `waves` is a list of `(amplitude, phase_deg)` pairs for sinusoids at one shared frequency. Return `(amplitude, phase_deg)` of their sum, both rounded to 4 decimal places, with the phase in the range −180 < phase ≤ 180. If the sum is (nearly) zero, with amplitude below 1e-9, return `(0.0, 0.0)`.
```python starter
def add_waves(waves):
    return round(sum(a for a, p in waves), 4), round(sum(p for a, p in waves), 4)
```
```python solution
def add_waves(waves):
    total = sum(cmath.rect(a, math.radians(p)) for a, p in waves)
    if abs(total) < 1e-9:
        return 0.0, 0.0
    return round(abs(total), 4), round(math.degrees(cmath.phase(total)), 4)
```
```python test
assert add_waves([(10, 0), (6, 60)]) == (14.0, 21.7868), "10 at 0 and 6 at 60 degrees: 14 at about 21.79 degrees. Add phasors, not amplitudes."
assert add_waves([(5, 0), (5, 0)]) == (10.0, 0.0), "In step: amplitudes add."
assert add_waves([(5, 0), (5, 180)]) == (0.0, 0.0), "Opposite phases cancel; return (0.0, 0.0)."
assert add_waves([(3, 0), (4, 90)]) == (5.0, 53.1301), "90 degrees apart: a 3-4-5 triangle."
assert add_waves([(1, 0), (1, 120), (1, -120)]) == (0.0, 0.0), "Three equal waves 120 degrees apart cancel, as in three-phase power."
assert add_waves([(2, 170), (2, -170)]) == (3.9392, 180.0), "Phases near 180 must come out as 180, not -180 or 360."
"SUCCESS: You added sinusoids by adding their phasors."
```
Hint: Turn each pair into `cmath.rect(a, math.radians(p))`, add them, then read `abs` and `cmath.phase` of the total. Check for a near-zero total first.
:::

## 3. Differentiating is multiplying by iω

The reason phasors are worth the trouble is what they do to derivatives. Differentiate A e^{iφ} e^{iωt} with respect to time: the chain rule brings down iω, giving iω · A e^{iφ} e^{iωt}. Taking the real part commutes with differentiating, so the derivative of the wave is the wave whose phasor is iω times the original. Multiplying by i turns the phasor 90° ahead, and multiplying by ω scales it. Indeed the derivative of cos ωt is −ω sin ωt = ω cos(ωt + 90°).

Now look at circuit components. A resistor obeys v = R i (Ohm's law). An inductor obeys v = L di/dt: its voltage is proportional to how fast the current changes. A capacitor obeys i = C dv/dt. In phasors, derivatives become multiplication by iω, so these become V = R I, V = iωL I and V = I/(iωC). All three are now "V = Z I" for a complex number Z called the **impedance**, measured in ohms. Calculus has turned into multiplication.

::: math
\[ \frac{d}{dt}\operatorname{Re}\!\big(\mathbf{X}e^{i\omega t}\big) = \operatorname{Re}\!\big(i\omega\mathbf{X}\,e^{i\omega t}\big), \qquad Z_R = R, \quad Z_L = i\omega L, \quad Z_C = \frac{1}{i\omega C} = -\frac{i}{\omega C} \]
- $L$: inductance (henries, H); $C$: capacitance (farads, F); $Z$: impedance (ohms, Ω).
- An inductor's voltage leads its current by 90°; a capacitor's voltage lags its current by 90°.
In code: check numerically that the derivative of a wave matches iω times its phasor, then compute the impedances of a coil and a capacitor at 50 Hz.
:::

Predict before running: an inductor's impedance is iωL. If the frequency doubles, what happens to it? And to a capacitor's?

```python type
X = cmath.rect(2.0, math.radians(30))
t = np.linspace(0, 0.02, 4001)
x = np.real(X * np.exp(1j * w * t))
numeric = np.gradient(x, t)
from_phasor = np.real(1j * w * X * np.exp(1j * w * t))
print(f"largest difference, numerical derivative vs i*omega*phasor: {np.max(np.abs(numeric - from_phasor)[5:-5]):.3f} (wave peaks at {abs(w * X):.1f})")
L, C = 0.1, 100e-6
for freq in [50, 100]:
    om = 2 * math.pi * freq
    ZL, ZC = 1j * om * L, 1 / (1j * om * C)
    print(f"{freq:3d} Hz: coil 0.1 H -> {ZL:.2f} ohm, capacitor 100 uF -> {ZC:.2f} ohm")
```

```output
largest difference, numerical derivative vs i*omega*phasor: 0.000 (wave peaks at 628.3)
 50 Hz: coil 0.1 H -> 0.00+31.42j ohm, capacitor 100 uF -> 0.00-31.83j ohm
100 Hz: coil 0.1 H -> 0.00+62.83j ohm, capacitor 100 uF -> 0.00-15.92j ohm
```

The numerical derivative and the iω-times-phasor wave agree to within the step size's error, a tiny fraction of the derivative's 628 peak. At 50 Hz the 0.1 H coil has impedance 31.4i Ω and the 100 µF capacitor −31.8i Ω. Doubling the frequency doubles the coil's impedance and halves the capacitor's. That is why capacitors pass high frequencies and block low ones, and coils do the opposite, the basis of every filter in audio and radio.

## 4. Ohm's law with complex numbers

Components in series share one current, and their voltages add, so their impedances add: Z = Z₁ + Z₂ + …. Then I = V/Z, exactly like Ohm's law, but with complex division. The modulus of I is the peak current, and its argument tells you how far the current lags or leads the voltage. Components in parallel share one voltage, and their currents add, so 1/Z = 1/Z₁ + 1/Z₂ + …, the same rules as for resistors.

Take a series circuit of R = 10 Ω, L = 0.1 H and C = 100 µF on the 230 V, 50 Hz supply. Z = 10 + 31.4i − 31.8i ≈ 10 − 0.4i Ω. The coil and capacitor nearly cancel, so the current is large and almost in phase with the voltage. Change the frequency and they no longer cancel. The frequency where they cancel exactly, where ωL = 1/(ωC), is the **resonant frequency** ω₀ = 1/√(LC). At resonance the current is limited only by R, and that sharp peak is how a radio tunes to one station.

::: math
\[ Z = R + i\Big(\omega L - \frac{1}{\omega C}\Big), \qquad \mathbf{I} = \frac{\mathbf{V}}{Z}, \qquad \omega_0 = \frac{1}{\sqrt{LC}}, \quad f_0 = \frac{\omega_0}{2\pi} \]
- At $\omega_0$ the imaginary part of Z is zero and $|\mathbf{I}| = |\mathbf{V}|/R$, the largest possible.
In code: compute the current at 50 Hz, then sweep the frequency and plot the peak current, marking the resonance.
:::

Predict before running: with L = 0.1 H and C = 100 µF, what is the resonant frequency in hertz?

```python type
R, L, C = 10.0, 0.1, 100e-6
V = cmath.rect(Vm, 0)
def series_current(freq):
    om = 2 * math.pi * freq
    Z = R + 1j * om * L + 1 / (1j * om * C)
    return V / Z, Z
I, Z = series_current(50)
print(f"50 Hz: Z = {Z:.3f} ohm, current peak {abs(I):.2f} A at {math.degrees(cmath.phase(I)):+.2f} deg")
f0 = 1 / (2 * math.pi * math.sqrt(L * C))
print(f"resonant frequency f0 = {f0:.3f} Hz, current there {abs(series_current(f0)[0]):.2f} A = Vm / R")
freqs = np.linspace(10, 150, 1401)
peaks = [abs(series_current(fr)[0]) for fr in freqs]
fig, ax = plt.subplots(figsize=(7, 3.5))
ax.plot(freqs, peaks)
ax.axvline(f0, linestyle="--", color="gray", label=f"f0 = {f0:.1f} Hz")
ax.set(xlabel="frequency (Hz)", ylabel="peak current (A)", title="Series RLC circuit: current peaks at resonance")
ax.legend()
fig.tight_layout()
plt.show()
```

```output
50 Hz: Z = 10.000-0.415j ohm, current peak 32.50 A at +2.38 deg
resonant frequency f0 = 50.329 Hz, current there 32.53 A = Vm / R
```

At 50 Hz the impedance is 10 − 0.42i Ω, so the current is 32.5 A peak, leading the voltage by 2.4° because the capacitor slightly wins. The resonant frequency is 50.33 Hz, where the current reaches Vm/R = 32.53 A. Away from resonance the current falls off quickly: at 25 Hz or 100 Hz the uncancelled reactance is tens of ohms. The narrow peak in the plot is the resonance.

::: challenge Series circuit current [medium]
Write `series_rlc(V_rms, freq, R, L, C)` returning `(Z, I_rms, phase_deg)` for a series circuit on a sinusoidal supply: `Z` the complex impedance, `I_rms` the RMS current as a float, and `phase_deg` the angle by which the current leads the voltage (negative if it lags), in degrees. Treat `L = 0` as no inductor and `C = None` as no capacitor (a wire in its place). Round `I_rms` and `phase_deg` to 3 decimal places. Raise `ValueError` if the total impedance is zero.
```python starter
def series_rlc(V_rms, freq, R, L, C):
    om = 2 * math.pi * freq
    Z = R + om * L + 1 / (om * C)
    return Z, round(V_rms / Z, 3), 0.0
```
```python solution
def series_rlc(V_rms, freq, R, L, C):
    om = 2 * math.pi * freq
    Z = complex(R, om * L)
    if C is not None:
        Z += 1 / (1j * om * C)
    if abs(Z) == 0:
        raise ValueError("zero impedance")
    I = V_rms / Z
    return Z, round(abs(I), 3), round(math.degrees(cmath.phase(I)), 3)
```
```python test
_Z, _I, _p = series_rlc(230, 50, 100, 0, None)
assert _Z == 100 and _I == 2.3 and _p == 0, "A plain 100 ohm resistor: 2.3 A, in phase."
_Z, _I, _p = series_rlc(230, 50, 10, 0.1, None)
assert math.isclose(_Z.imag, 2 * math.pi * 5), "A coil adds i * omega * L to the impedance."
assert _I == 6.976 and _p == -72.343, "RL circuit: the current lags the voltage, so the phase is negative."
_Z, _I, _p = series_rlc(230, 50, 10, 0, 100e-6)
assert _I == 6.893 and _p == 72.559, "RC circuit: the capacitor's impedance is 1/(i omega C), and the current leads."
_Z, _I, _p = series_rlc(230, 50.329212, 10, 0.1, 100e-6)
assert _I == 23.0 and abs(_p) < 0.01, "At resonance the coil and capacitor cancel: the current is V/R, in phase."
try:
    series_rlc(230, 50, 0, 0, None)
except ValueError:
    pass
else:
    assert False, "Zero total impedance must raise ValueError."
"SUCCESS: You solved an AC circuit with Ohm's law in complex numbers."
```
Hint: Build Z as a complex number: `complex(R, om * L)`, plus `1 / (1j * om * C)` when there is a capacitor. Then I = V/Z; its modulus is the RMS current when V is RMS, and its phase angle is the lead (positive) or lag (negative).
:::

## 5. A filter: how much gets through

A resistor R and a capacitor C in series, with the output taken across the capacitor, make a **low-pass filter**: it lets slow signals through and blocks fast ones. Treat it as a voltage divider with impedances. The output is the input times Z_C/(R + Z_C) = 1/(1 + iωRC). That complex ratio is the filter's **transfer function** H. Its modulus is the **gain**, how much of the input amplitude survives, and its argument is the phase shift the filter adds.

At low frequency, ωRC is small and H ≈ 1: everything passes. At high frequency H ≈ 1/(iωRC), which shrinks as the frequency grows. The crossover, where ωRC = 1, is the **cutoff frequency** f_c = 1/(2πRC). There the gain is 1/|1 + i| = 1/√2 ≈ 0.707 and the phase is −45°. Audio engineers quote the gain in decibels, 20 log₁₀|H|, so the cutoff is the "−3 dB point".

::: math
\[ H(\omega) = \frac{Z_C}{R + Z_C} = \frac{1}{1 + i\omega RC}, \qquad |H| = \frac{1}{\sqrt{1 + (\omega RC)^2}}, \qquad f_c = \frac{1}{2\pi RC} \]
- $|H|$: gain (output amplitude ÷ input amplitude); $\arg H$: phase shift added by the filter.
- Gain in decibels: $20\log_{10}|H|$; at $f_c$ it is about −3 dB.
In code: a 1 kΩ resistor and 0.1 µF capacitor; compute the gain and phase at a few frequencies, and plot the gain against frequency on logarithmic axes.
:::

Predict before running: what is this filter's cutoff frequency? At ten times the cutoff, roughly what fraction of the amplitude gets through?

```python type
R, C = 1000.0, 0.1e-6
fc = 1 / (2 * math.pi * R * C)
print(f"cutoff frequency {fc:.1f} Hz")
for freq in [fc / 10, fc, 10 * fc, 100 * fc]:
    H = 1 / (1 + 1j * 2 * math.pi * freq * R * C)
    print(f"{freq:9.1f} Hz: gain {abs(H):.4f} ({20 * math.log10(abs(H)):6.2f} dB), phase {math.degrees(cmath.phase(H)):6.1f} deg")
freqs = np.logspace(1, 6, 400)
H = 1 / (1 + 1j * 2 * np.pi * freqs * R * C)
fig, ax = plt.subplots(figsize=(7, 3.5))
ax.semilogx(freqs, 20 * np.log10(np.abs(H)))
ax.axvline(fc, linestyle="--", color="gray", label=f"cutoff {fc:.0f} Hz")
ax.set(xlabel="frequency (Hz)", ylabel="gain (dB)", title="RC low-pass filter: one complex division per frequency")
ax.legend()
fig.tight_layout()
plt.show()
```

```output
cutoff frequency 1591.5 Hz
    159.2 Hz: gain 0.9950 ( -0.04 dB), phase   -5.7 deg
   1591.5 Hz: gain 0.7071 ( -3.01 dB), phase  -45.0 deg
  15915.5 Hz: gain 0.0995 (-20.04 dB), phase  -84.3 deg
 159154.9 Hz: gain 0.0100 (-40.00 dB), phase  -89.4 deg
```

The cutoff is about 1592 Hz. A tenth of that passes almost untouched; at the cutoff the gain is 0.707 (−3 dB) with a −45° phase shift; at ten times the cutoff only about 10% gets through (−20 dB), and at a hundred times, 1% (−40 dB). On log axes the gain falls along a straight line above the cutoff, 20 dB for every factor of ten in frequency. Every point on the curve came from one complex division.

::: challenge Low-pass filter response [hard]
Write `lowpass(R, C, freq)` returning `(gain, gain_db, phase_deg)` for the RC low-pass filter at the given frequency, each rounded to 3 decimal places. Then write `frequency_for_gain(R, C, gain)` returning the frequency in hertz (rounded to 3 decimal places) at which the gain equals `gain`, for 0 < gain < 1, found by solving |H| = gain for ω. Raise `ValueError` for a gain outside (0, 1).
```python starter
def lowpass(R, C, freq):
    H = 1 / (1 + 2 * math.pi * freq * R * C)
    return round(H, 3), round(20 * math.log10(H), 3), 0.0

def frequency_for_gain(R, C, gain):
    return round(gain / (2 * math.pi * R * C), 3)
```
```python solution
def lowpass(R, C, freq):
    H = 1 / (1 + 1j * 2 * math.pi * freq * R * C)
    g = abs(H)
    return round(g, 3), round(20 * math.log10(g), 3), round(math.degrees(cmath.phase(H)), 3)

def frequency_for_gain(R, C, gain):
    if not 0 < gain < 1:
        raise ValueError("gain must be between 0 and 1")
    om = math.sqrt(1 / gain ** 2 - 1) / (R * C)
    return round(om / (2 * math.pi), 3)
```
```python test
_fc = 1 / (2 * math.pi * 1000 * 0.1e-6)
assert lowpass(1000, 0.1e-6, _fc) == (0.707, -3.01, -45.0), "At the cutoff: gain 1/sqrt(2), -3 dB, -45 degrees. H = 1/(1 + i omega R C) is complex."
assert lowpass(1000, 0.1e-6, 0) == (1.0, 0.0, 0.0), "At zero frequency everything passes."
assert lowpass(1000, 0.1e-6, 10 * _fc) == (0.1, -20.043, -84.289), "At ten times the cutoff, about a tenth passes."
assert math.isclose(frequency_for_gain(1000, 0.1e-6, 1 / math.sqrt(2)), round(_fc, 3)), "Gain 1/sqrt(2) happens at the cutoff frequency."
assert frequency_for_gain(1000, 1e-6, 0.5) == 275.664, "Solve 1/sqrt(1 + (omega R C)^2) = gain for omega, then divide by 2 pi."
for _g in (0, 1, 1.5, -0.2):
    try:
        frequency_for_gain(1000, 1e-6, _g)
    except ValueError:
        pass
    else:
        assert False, "Reject gains outside the open interval (0, 1)."
"SUCCESS: You computed a filter's response from its complex transfer function and inverted it."
```
Hint: In `lowpass`, the `1j` is what makes H complex; without it the gain and phase are wrong. For the inverse, square both sides of 1/√(1 + (ωRC)²) = g to get (ωRC)² = 1/g² − 1, take the square root, divide by RC, then by 2π.
:::

## Reference: phasors

- A sinusoid A cos(ωt + φ) is Re(A e^{iφ} e^{iωt}); its phasor is A e^{iφ}.
- Same-frequency waves add by adding phasors. Different frequencies must not be combined this way.
- d/dt becomes multiplication by iω: the derivative leads by 90° and scales by ω.
- Impedances: Z_R = R, Z_L = iωL, Z_C = 1/(iωC). Series impedances add; parallel ones add as reciprocals.
- Ohm's law: I = V/Z. |I| is the amplitude; arg I − arg V is the lead (positive) or lag (negative).
- Resonance where ωL = 1/(ωC): ω₀ = 1/√(LC). RC low-pass: H = 1/(1 + iωRC), cutoff 1/(2πRC), −3 dB.

As a transfer task, swap the resistor and capacitor in the filter, taking the output across the resistor, and predict whether it now passes low or high frequencies before computing H = R/(R + Z_C). The next lesson returns to geometry and asks how to combine rotation, scaling and translation into one matrix, using an extra coordinate.
