# Transfer functions, poles and zeros

The feedback lesson simulated every loop step by step. That works, but it hides the structure: why does one loop settle smoothly and another ring, why does a gain of 8.5 and not 9 mark the edge of stability? Engineers answer such questions with a compact algebra. A linear system with constant coefficients turns an exponential input e^{st} into the same exponential multiplied by a number H(s), which depends only on s. That function, the **transfer function**, is a ratio of polynomials. The roots of its denominator, the **poles**, are the system's natural modes: they say how it rings, decays or blows up. The roots of its numerator, the **zeros**, are the inputs it blocks. Connecting systems in series, in parallel or in a feedback loop becomes multiplication and division of these ratios.

This lesson derives the transfer function of a mass–spring–damper and checks it by simulation; reconstructs an impulse response from its poles; shows what zeros do, including the strange wrong-way response of a zero in the right half-plane; moves the closed-loop poles with the gain and finds where they cross into instability, the **root locus**; and approximates a pure delay by a ratio of polynomials to recover the critical gain of the feedback lesson.

Prerequisites: [feedback and control](#/notebook-lab?lesson=math-feedback), [second-order linear equations](#/notebook-lab?lesson=math-second-order-linear), [rational functions](#/notebook-lab?lesson=math-rational-functions) and [complex numbers](#/notebook-lab?lesson=math-complex-numbers). Run the demos in order: the first one imports the libraries the rest use.

## 1. Exponentials in, exponentials out

Take the mass–spring–damper m y″ + c y′ + k y = u. Try an input u = e^{st} for a complex number s and guess an output y = H e^{st} of the same shape. Each derivative brings down a factor s, so the equation becomes (ms² + cs + k)H e^{st} = e^{st}, and H(s) = 1/(ms² + cs + k). Any linear system with constant coefficients works the same way: derivatives become powers of s, and the ratio of output to input for an exponential is a ratio of polynomials in s. Real inputs are real parts of complex exponentials: s = 0 is a constant, s = iω a sinusoid, s = σ + iω a sinusoid that grows or decays. After the system's own transients have died away, the output to e^{st} is exactly H(s)e^{st}. The Laplace transform makes this formal by writing any input as a combination of exponentials, but the exponential idea is all that is needed to use transfer functions.

::: math
\[ u = e^{st} \;\Rightarrow\; y = H(s)e^{st}, \qquad m y'' + c y' + k y = u \;\Rightarrow\; H(s) = \frac{1}{ms^2 + cs + k} \]
In code: for m = 1, c = 1, k = 4, simulate the response to the real parts of e^{st} for s = 0, s = 2i and s = −0.1 + 1.5i, and compare the simulated output late in the run with the real part of H(s)e^{st}.
:::

Predict before running: which of the three inputs will produce the largest output relative to the input?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal, interpolate
from scipy.optimize import brentq

num, den = [1.0], [1.0, 1.0, 4.0]
H = lambda s: np.polyval(num, s) / np.polyval(den, s)
sys = signal.lti(num, den)
t = np.linspace(0, 40, 40001)
rows = []
for s0 in (0.0, 2j, -0.1 + 1.5j):
    u = np.real(np.exp(s0 * t))
    _, y, _ = signal.lsim(sys, u, t)
    late = t > 30
    predicted = np.real(H(s0) * np.exp(s0 * t))
    rows.append({"s": str(s0), "|H(s)|": round(abs(H(s0)), 4), "phase of H (deg)": round(math.degrees(np.angle(H(s0))), 1),
                 "max |simulated - Re(H e^st)| late": f"{np.max(np.abs(y[late] - predicted[late])):.1e}",
                 "output size late": f"{np.max(np.abs(y[late])):.2e}"})
print(pd.DataFrame(rows).to_string(index=False))
print("poles of H:", np.round(np.roots(den), 4))
```

```output
          s  |H(s)|  phase of H (deg) max |simulated - Re(H e^st)| late output size late
        0.0  0.2500               0.0                           5.1e-08         2.50e-01
         2j  0.5000             -90.0                           1.6e-07         5.00e-01
(-0.1+1.5j)  0.4882             -35.9                           9.9e-08         2.24e-02
poles of H: [-0.5+1.9365j -0.5-1.9365j]
```

Once the system's own vibration has decayed, the simulated output matches the real part of H(s)e^{st} to within the accuracy of the simulation for all three inputs, so a single complex number per input frequency describes the system completely. For the constant input, s = 0, the gain is 1/k = 0.25, the static deflection of the spring. For the sinusoid at 2 rad/s the gain is 0.5, twice as much, with a phase lag of 90°: 2 rad/s is the undamped natural frequency √(k/m), where the spring and the mass cancel and only the damper resists, the resonance of the forced oscillation lesson. The decaying sinusoid has its own gain and phase, and it too passes through exactly. The poles, −0.5 ± 1.94i, are the values of s where the denominator vanishes and H is infinite: inputs there would meet no resistance at all.

::: challenge Evaluating a transfer function [easy]
Write `evaluate_tf(num, den, s)` returning H(s) for polynomial coefficient lists num and den in NumPy's order, highest power first, at a real or complex s.
```python starter
def evaluate_tf(num, den, s):
    return np.polyval(num[::-1], s) / np.polyval(den[::-1], s)
```
```python solution
def evaluate_tf(num, den, s):
    return np.polyval(num, s) / np.polyval(den, s)
```
```python test
assert abs(evaluate_tf([1.0], [1.0, 1.0, 4.0], 2j) - 1 / (2j)) < 1e-12, "H(2i) = 1/(-4 + 2i + 4)."
assert abs(evaluate_tf([2.0, 3.0], [1.0, 5.0, 6.0], 1.0) - 5 / 12) < 1e-12, "(2s + 3)/(s^2 + 5s + 6) at s = 1."
"SUCCESS: You evaluated a transfer function."
```
Hint: np.polyval already expects the highest power first, so the lists can be passed as they are.
:::

## 2. Poles are the modes

Factor the denominator and split H(s) into partial fractions, Σ rₖ/(s − pₖ). Each term is the transfer function of a single mode, whose impulse response is rₖe^{pₖt}. So the impulse response of the whole system is a sum of exponentials, one per pole, each weighted by its **residue**. The pole's position in the complex plane tells everything about its mode. The real part sets the decay rate: negative means the mode dies away with time constant 1/|Re p|, positive means it grows. The imaginary part sets the oscillation frequency. A system is stable exactly when every pole lies in the left half-plane. Complex poles come in conjugate pairs, which combine into a real decaying sinusoid.

::: math
\[ H(s) = \sum_k \frac{r_k}{s - p_k} \;\Rightarrow\; h(t) = \sum_k r_k e^{p_k t}, \qquad \text{stable} \iff \operatorname{Re} p_k < 0 \text{ for all } k \]
In code: for four transfer functions, find the poles and residues with signal.residue, rebuild the impulse response as Σ rₖe^{pₖt}, compare it with SciPy's impulse response, and tabulate each pole's time constant, frequency and stability.
:::

Predict before running: 1/(s² − 0.2s + 4) differs from a stable oscillator only in the sign of the middle coefficient. What will its impulse response do?

```python type
systems = {
    "1/(s+2)": ([1.0], [1.0, 2.0]),
    "1/(s^2+0.4s+4)": ([1.0], [1.0, 0.4, 4.0]),
    "1/(s^2-0.2s+4)": ([1.0], [1.0, -0.2, 4.0]),
    "(s+3)/((s+1)(s+2)(s+5))": ([1.0, 3.0], np.polymul(np.polymul([1, 1], [1, 2]), [1, 5])),
}
tt = np.linspace(0, 20, 2001)
rows = []
fig, ax = plt.subplots(figsize=(8, 3))
for name, (n_, d_) in systems.items():
    r_, p_, _ = signal.residue(n_, d_)
    h_rebuilt = np.real(sum(rk * np.exp(pk * tt) for rk, pk in zip(r_, p_)))
    _, h_scipy = signal.impulse((n_, d_), T=tt)
    for pk in p_:
        if pk.imag < -1e-12:
            continue
        rows.append({"system": name, "pole": np.round(pk, 3), "time constant 1/|Re p|": round(1 / abs(pk.real), 2),
                     "frequency Im p (rad/s)": round(abs(pk.imag), 3), "stable mode": bool(pk.real < 0)})
    print(f"{name:26s} rebuilt from residues vs scipy: max difference {np.max(np.abs(h_rebuilt - h_scipy)):.1e}")
    ax.plot(tt, h_scipy, label=name)
print(pd.DataFrame(rows).to_string(index=False))
ax.set_ylim(-3, 3); ax.set_xlabel("t"); ax.set_title("impulse responses"); ax.legend(fontsize=8); plt.show()
```

```output
1/(s+2)                    rebuilt from residues vs scipy: max difference 1.0e-15
1/(s^2+0.4s+4)             rebuilt from residues vs scipy: max difference 5.3e-15
1/(s^2-0.2s+4)             rebuilt from residues vs scipy: max difference 1.6e-13
(s+3)/((s+1)(s+2)(s+5))    rebuilt from residues vs scipy: max difference 5.0e-16
                 system          pole  time constant 1/|Re p|  frequency Im p (rad/s)  stable mode
                1/(s+2) -2.000+0.000j                     0.5                   0.000         True
         1/(s^2+0.4s+4) -0.200+1.990j                     5.0                   1.990         True
         1/(s^2-0.2s+4)  0.100+1.997j                    10.0                   1.997        False
(s+3)/((s+1)(s+2)(s+5)) -1.000+0.000j                     1.0                   0.000         True
(s+3)/((s+1)(s+2)(s+5)) -2.000+0.000j                     0.5                   0.000         True
(s+3)/((s+1)(s+2)(s+5)) -5.000+0.000j                     0.2                   0.000         True
```

The impulse responses rebuilt from poles and residues agree with SciPy's to rounding level, so the partial fractions really are the whole story. The first-order system has one real pole at −2 and decays with time constant 0.5. The lightly damped oscillator's poles at −0.2 ± 1.99i give a sinusoid at almost 2 rad/s that decays with time constant 5. Flipping the sign of the damping puts the poles at +0.1 ± 2.00i, in the right half-plane, and the same sinusoid grows instead, without limit: a system that feeds energy into its own vibration. The third-order system's three real poles each contribute an exponential, the one at −1 lasting longest, so it dominates the response after the first second. To read a system's behaviour, look at its poles: the ones closest to the imaginary axis decay slowest and dominate.

## 3. Zeros block and reverse

A zero z, a root of the numerator, makes H(z) = 0: an input e^{zt} produces no forced output at all. Zeros on the imaginary axis at ±iω block a sinusoid of that frequency completely, which is how a notch filter removes mains hum. Zeros also shape transients. A zero in the right half-plane, Re z > 0, produces a famous oddity: the step response first moves the wrong way before heading for its final value. It happens in real systems. Raise the feedwater flow into a steam boiler and the water level first drops, because the cold water collapses steam bubbles, before it rises; pull up an aircraft's elevator and it first loses a little height before climbing. Such systems are hard to control, because a controller reacting to the first movement acts in the wrong direction.

::: math
\[ H(z) = 0 \Rightarrow e^{zt} \text{ is blocked}, \qquad H(s) = \frac{s^2 + 1}{(s+1)(s+2)(s+3)} \text{ blocks } \sin t, \qquad \frac{1 - s}{(s+1)^2} \text{ vs } \frac{1 + s}{(s+1)^2} \]
In code: drive (s² + 1)/((s + 1)(s + 2)(s + 3)) with sin t and sin 2t and measure the steady output amplitude; then compare the step responses of (1 − s)/(s + 1)² and (1 + s)/(s + 1)², which have the same poles and the same final value.
:::

Predict before running: the step response of (1 − s)/(s + 1)² ends at 1. How far below zero does it go first?

```python type
n_notch = [1.0, 0.0, 1.0]
d_notch = np.polymul(np.polymul([1, 1], [1, 2]), [1, 3])
t3 = np.linspace(0, 60, 60001)
for w in (1.0, 2.0):
    _, y, _ = signal.lsim((n_notch, d_notch), np.sin(w * t3), t3)
    print(f"input sin({w:.0f}t): steady output amplitude {np.max(np.abs(y[t3 > 40])):.2e}; |H(i{w:.0f})| = {abs(np.polyval(n_notch, 1j * w) / np.polyval(d_notch, 1j * w)):.2e}")

t4 = np.linspace(0, 10, 2001)
for name, n_ in (("(1 - s)/(s+1)^2, zero at +1", [-1.0, 1.0]), ("(1 + s)/(s+1)^2, zero at -1", [1.0, 1.0])):
    _, ystep = signal.step((n_, [1.0, 2.0, 1.0]), T=t4)
    print(f"{name}: lowest value {ystep.min():+.3f} at t = {t4[np.argmin(ystep)]:.2f}, value at t = 10: {ystep[-1]:.4f}")
```

```output
input sin(1t): steady output amplitude 1.02e-14; |H(i1)| = 0.00e+00
input sin(2t): steady output amplitude 1.32e-01; |H(i2)| = 1.32e-01
(1 - s)/(s+1)^2, zero at +1: lowest value -0.213 at t = 0.50, value at t = 10: 0.9990
(1 + s)/(s+1)^2, zero at -1: lowest value +0.000 at t = 0.00, value at t = 10: 1.0000
```

The zeros at ±i block the sinusoid at 1 rad/s: its steady output is zero to the accuracy of the simulation, while sin 2t passes with the gain |H(2i)| predicts. The two step responses share their poles and their final value, 1, yet behave differently. With the zero at −1, the zero cancels one of the poles and the response is a plain exponential rise. With the zero at +1, the response first dips to −0.21, at t = 0.5, before turning round and rising to 1. The dip has a simple explanation: (1 − s)/(s + 1)² is the sum of 1/(s + 1)² and −s/(s + 1)², the second being the derivative of the first with a minus sign, and just after the step the derivative term dominates and pulls the output down. A controller for such a process must be patient, because aggressive correction based on the first reaction makes things worse.

## 4. Block algebra and the root locus

Transfer functions combine by algebra. Systems in series multiply, systems in parallel add, and a feedback loop with forward path G and controller K in the return path gives KG/(1 + KG) from reference to output. The closed loop's poles are the roots of 1 + KG(s) = 0, the **characteristic equation**: for G = N/D they are the roots of D + KN. As the gain K grows from zero, these roots start at the poles of G and move. Their paths, drawn in the complex plane, form the **root locus**. Where a path crosses the imaginary axis, the loop changes from stable to unstable, and the crossing point gives both the critical gain and the frequency of the oscillation at that gain.

::: math
\[ \text{series } G_1G_2, \quad \text{parallel } G_1 + G_2, \quad \text{feedback } \frac{KG}{1 + KG}; \qquad G = \frac{1}{s(s+1)(s+3)}: \;\; s^3 + 4s^2 + 3s + K = 0 \]
In code: compute the closed-loop poles of proportional control around G = 1/(s(s + 1)(s + 3)) for several gains; find the gain at which the largest real part crosses zero, and the oscillation frequency there; compare with the exact answer K = 12, ω = √3 from the characteristic polynomial; and plot the root locus.
:::

Predict before running: at small gain the closed-loop poles are real. Which two will meet and leave the real axis as the gain grows?

```python type
N_g, D_g = np.array([1.0]), np.polymul(np.polymul([1.0, 0.0], [1.0, 1.0]), [1.0, 3.0])
def closed_poles(K):
    return np.roots(np.polyadd(D_g, K * N_g))
for K in (0.2, 0.5, 2.0, 6.0, 12.0, 20.0):
    print(f"K = {K:5.1f}: closed-loop poles {np.round(np.sort_complex(closed_poles(K)), 3)}")
K_crit = brentq(lambda K: closed_poles(K).real.max(), 1.0, 30.0)
w_crit = np.abs(closed_poles(K_crit).imag).max()
print(f"\ncritical gain {K_crit:.4f} (exact 12), oscillation frequency {w_crit:.4f} rad/s (exact sqrt(3) = {math.sqrt(3):.4f})")
Ks = np.linspace(0, 30, 1500)
locus = np.array([np.sort_complex(closed_poles(K)) for K in Ks])
plt.figure(figsize=(5, 4))
for j in range(3):
    plt.plot(locus[:, j].real, locus[:, j].imag, ".", ms=1.5)
plt.plot(np.roots(D_g).real, np.roots(D_g).imag, "kx", ms=8, label="open-loop poles")
plt.axvline(0, color="gray", lw=0.6); plt.xlabel("Re s"); plt.ylabel("Im s"); plt.title("root locus, K from 0 to 30"); plt.legend(); plt.show()
```

```output
K =   0.2: closed-loop poles [-3.032+0.j -0.894+0.j -0.074+0.j]
K =   0.5: closed-loop poles [-3.078+0.j -0.685+0.j -0.237+0.j]
K =   2.0: closed-loop poles [-3.27 +0.j    -0.365-0.692j -0.365+0.692j]
K =   6.0: closed-loop poles [-3.629+0.j    -0.186-1.272j -0.186+1.272j]
K =  12.0: closed-loop poles [-4.+0.j     0.-1.732j  0.+1.732j]
K =  20.0: closed-loop poles [-4.363+0.j     0.182-2.133j  0.182+2.133j]

critical gain 12.0000 (exact 12), oscillation frequency 1.7321 rad/s (exact sqrt(3) = 1.7321)
```

At small gain the closed-loop poles sit close to the open-loop poles at 0, −1 and −3. As K grows, the poles from 0 and −1 move towards each other, meet on the real axis between them (at s ≈ −0.45, when K ≈ 0.63, which is why K = 0.5 still shows three real poles) and leave it as a complex pair, giving an oscillating response that becomes less damped as the gain rises, while the third pole moves left. At K = 12 the pair reaches the imaginary axis at ±1.732i, and beyond that it enters the right half-plane: the loop is unstable. The numerical search finds K = 12 and ω = √3, the values that substituting s = iω into s³ + 4s² + 3s + K = 0 gives exactly (the real part gives K = 4ω², the imaginary part ω² = 3). The root locus shows the whole story of a loop on one picture: how damping falls as the gain rises, and where stability ends.

::: challenge A feedback loop's transfer function [medium]
Write `feedback_tf(num_g, den_g, K)` returning (num, den) as NumPy arrays for the closed loop KG/(1 + KG) with G = num_g/den_g: the numerator is K·num_g and the denominator den_g + K·num_g, added with np.polyadd so that polynomials of different degree line up.
```python starter
def feedback_tf(num_g, den_g, K):
    return K * np.asarray(num_g, dtype=float), np.asarray(den_g, dtype=float)
```
```python solution
def feedback_tf(num_g, den_g, K):
    num = K * np.asarray(num_g, dtype=float)
    return num, np.polyadd(np.asarray(den_g, dtype=float), num)
```
```python test
_n, _d = feedback_tf([1.0], [1.0, 4.0, 3.0, 0.0], 12.0)
assert np.allclose(_d, [1, 4, 3, 12]), "Closing the loop gives s^3 + 4s^2 + 3s + 12."
_n2, _d2 = feedback_tf([2.0, 1.0], [1.0, 3.0, 5.0], 0.5)
_s = 0.7 + 0.3j
_G = np.polyval([2.0, 1.0], _s) / np.polyval([1.0, 3.0, 5.0], _s)
assert abs(np.polyval(_n2, _s) / np.polyval(_d2, _s) - 0.5 * _G / (1 + 0.5 * _G)) < 1e-12, "Must equal KG/(1 + KG) at any s."
"SUCCESS: You closed a loop algebraically."
```
Hint: KG/(1 + KG) = (K N/D)/(1 + K N/D); multiply top and bottom by D.
:::

## 5. Delays and Padé approximants

A pure delay of θ seconds turns e^{st} into e^{s(t − θ)}, so its transfer function is e^{−θs}, which is not a ratio of polynomials. Root locus and pole calculations need polynomials, so the delay is replaced by a **Padé approximant**: the ratio of polynomials whose Taylor series matches e^{−θs} to as many terms as possible. The first-order one is (1 − θs/2)/(1 + θs/2). It has the right size at every real frequency, since numerator and denominator have equal size on the imaginary axis, and a phase that matches the delay's at low frequency. Note the zero at +2/θ: a delay behaves like a right-half-plane zero, which is why delays limit feedback in the same way.

The feedback lesson found, by a phase argument and by simulation, that proportional control of a first-order lag with τ = 10 s and a delay θ = 2 s becomes unstable at K_c ≈ 8.50. With a Padé approximant the same answer comes from the closed-loop poles.

::: math
\[ e^{-\theta s} \approx \frac{1 - \theta s/2}{1 + \theta s/2}\;(\text{order }1), \qquad 1 + K\frac{e^{-\theta s}}{\tau s + 1} = 0 \;\to\; (\tau s + 1)\,q(s) + K\,p(s) = 0 \]
In code: build Padé approximants of order 1, 2, 3 and 5 for e^{−2s} with scipy.interpolate.pade; check their phase error at 0.84 rad/s; then find the gain at which the closed-loop poles cross the imaginary axis for each, and compare with the exact critical gain 8.502.
:::

Predict before running: will the first-order Padé approximant give a critical gain close to 8.5?

```python type
tau, theta = 10.0, 2.0
w_test = 0.8443
rows = []
for order in (1, 2, 3, 5):
    taylor = [(-theta)**k / math.factorial(k) for k in range(2 * order + 1)]
    p, q = interpolate.pade(taylor, order)
    P_num, Q_den = p.coeffs, q.coeffs
    phase_err = math.degrees(np.angle(np.polyval(P_num, 1j * w_test) / np.polyval(Q_den, 1j * w_test)) - np.angle(np.exp(-1j * w_test * theta)))
    char = lambda K: np.roots(np.polyadd(np.polymul([tau, 1.0], Q_den), K * P_num)).real.max()
    Kc_pade = brentq(char, 1.0, 50.0)
    rows.append({"Pade order": order, "zeros (right half-plane)": np.round(np.roots(P_num), 3), "phase error at 0.84 rad/s (deg)": round((phase_err + 180) % 360 - 180, 3),
                 "critical gain": round(Kc_pade, 4)})
print(pd.DataFrame(rows).to_string(index=False))
omega = brentq(lambda w: w * theta + math.atan(w * tau) - math.pi, 1e-6, math.pi / theta)
print(f"exact critical gain from the phase condition: {math.sqrt(1 + (omega * tau)**2):.4f}")
```

```output
 Pade order                                                     zeros (right half-plane)  phase error at 0.84 rad/s (deg)  critical gain
          1                                                                        [1.0]                           16.401        11.0000
          2                                                 [(1.5+0.866j), (1.5-0.866j)]                            0.912         8.5797
          3                                 [(1.839+1.754j), (1.839-1.754j), (2.322+0j)]                            0.020         8.5040
          5 [(2.325+3.571j), (2.325-3.571j), (3.647+0j), (3.352+1.743j), (3.352-1.743j)]                            0.000         8.5024
exact critical gain from the phase condition: 8.5024
```

Every Padé approximant puts its zeros in the right half-plane, mirroring its poles, as a delay's stand-in must. The first-order approximant is not good enough here: at the oscillation frequency its phase is 16° off, and its critical gain comes out at 11.0, about 30% too high, which would lead a designer to trust gains that actually make the loop oscillate. The problem is that 0.84 rad/s times a 2 s delay is 1.7 radians of phase, too much for one pole and one zero to imitate. The second-order approximant cuts the phase error to 0.9° and the critical gain to 8.58, within 1%; third order gives 8.504, and fifth order agrees with the exact 8.5024 to every printed digit. A delay can therefore be brought into the polynomial algebra of transfer functions with a low-order approximant, as long as the frequencies that matter, here the crossing near 0.84 rad/s, are well inside the range where the approximant is accurate. The next lesson looks at transfer functions at real frequencies, s = iω, where they become the Bode plots used to design controllers.

## Reference: transfer functions, poles and zeros

- e^{st} in → H(s)e^{st} out; derivatives become powers of s; H is a ratio of polynomials for linear constant-coefficient systems.
- Poles = roots of the denominator = modes; h(t) = Σrₖe^{pₖt}; stable iff all Re p < 0; time constant 1/|Re p|, frequency Im p.
- Zeros block e^{zt}; imaginary-axis zeros notch out a frequency; right-half-plane zeros give wrong-way step responses.
- Series multiply, parallel add, feedback KG/(1 + KG); closed-loop poles are roots of D + KN; the root locus tracks them as K grows.
- Delay e^{−θs} ≈ Padé (1 − θs/2)/(1 + θs/2), …; Padé zeros lie in the right half-plane.

As a transfer task, write the transfer function of a DC motor from voltage to shaft speed, with an electrical time constant L/R and a mechanical time constant J/b, find its poles for realistic values, and decide which one dominates; then close a proportional speed loop around it and plot the root locus. The next lesson studies how transfer functions respond to steps and to sinusoids: step response and Bode plots.
