# Coupled oscillators

Hang two identical pendulums from a slightly flexible rod and start only one swinging. Within a minute it has nearly stopped and the other is swinging fully; then the motion flows back again. In 1665 Christiaan Huygens noticed that two pendulum clocks on the same wall beam ended up ticking in perfect opposition, whatever their starting state. Atoms in a crystal pass vibrations to their neighbours, which is how sound and heat travel through solids. Fireflies in Southeast Asia flash in unison across whole trees. All of these are **coupled oscillators**: oscillating systems that push on each other.

[Eigenvectors through vibration](#/notebook-lab?lesson=math-eigenvectors-through-vibration) showed that two masses joined by springs have normal modes, found as eigenvectors, and that every motion is a mixture of them. This lesson builds on that to study what coupling *does*: how weak coupling makes energy slosh back and forth, how a long chain of masses has modes that turn into waves, how fast a disturbance travels along such a chain, how oscillators with different natural rates can lock together, and why the frequencies of two coupled systems refuse to cross.

Prerequisites: [eigenvectors through vibration](#/notebook-lab?lesson=math-eigenvectors-through-vibration), [forced oscillation and resonance](#/notebook-lab?lesson=math-forced-oscillation) and [Runge–Kutta and solve_ivp](#/notebook-lab?lesson=math-runge-kutta). Run the demos in order: the first one imports the libraries the rest use.

## 1. Weak coupling: energy that sloshes

Take two identical oscillators, mass m and spring k, joined by a weak spring k_c. The normal modes are easy to guess: both moving together (the coupling spring is never stretched, so the frequency is ω₁ = √(k/m)), and moving opposite (the coupling spring is stretched twice as much, so ω₂ = √((k + 2k_c)/m), slightly higher). Starting only the first oscillator, with x₁ = 1 and x₂ = 0, is an equal mixture of both modes: x₁ = ½(cos ω₁t + cos ω₂t) and x₂ = ½(cos ω₁t − cos ω₂t).

These are the beats of [forced oscillation](#/notebook-lab?lesson=math-forced-oscillation), now between two oscillators. The product-to-sum formula turns them into a fast oscillation inside a slow envelope: x₁ = cos(Δt/2)cos(ω̄t) and x₂ = sin(Δt/2)sin(ω̄t), with Δ = ω₂ − ω₁. The energy flows completely from the first oscillator to the second in a time π/Δ, then flows back. The weaker the coupling, the smaller Δ and the slower, but just as complete, the transfer.

::: math
\[ \omega_1 = \sqrt{\frac km}, \quad \omega_2 = \sqrt{\frac{k + 2k_c}m}, \qquad x_1 = \cos\frac{\Delta t}{2}\cos\bar\omega t, \quad x_2 = \sin\frac{\Delta t}{2}\sin\bar\omega t, \qquad T_{\text{transfer}} = \frac{\pi}{\omega_2 - \omega_1} \]
In code: with m = k = 1 and k_c = 0.05, simulate from x₁ = 1, find when the first oscillator's energy is smallest and the second's largest, and compare with π/Δ; then repeat for k_c = 0.01.
:::

Predict before running: with k_c = 0.01 instead of 0.05, how many times longer does the transfer take?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp

def two_coupled(kc, T):
    rhs = lambda t, s: [s[2], s[3], -s[0] - kc * (s[0] - s[1]), -s[1] - kc * (s[1] - s[0])]
    ts = np.linspace(0, T, 200001)
    return ts, solve_ivp(rhs, (0, T), [1.0, 0.0, 0.0, 0.0], t_eval=ts, rtol=1e-11, atol=1e-12).y
for kc in (0.05, 0.01):
    d = math.sqrt(1 + 2 * kc) - 1
    ts, (x1, x2, v1, v2) = two_coupled(kc, 1.3 * math.pi / d)
    E1, E2 = 0.5 * (x1 ** 2 + v1 ** 2), 0.5 * (x2 ** 2 + v2 ** 2)
    i = int(np.argmax(E2))
    print(f"k_c = {kc}: oscillator 2 has the most energy, {E2[i]:.4f} of the total {0.5 + 0.5 * kc:.4f}, at t = {ts[i]:.2f} (oscillator 1 has {E1[i]:.5f}); pi/Delta = {math.pi / d:.2f}")
    if kc == 0.05:
        plt.plot(ts, x1, lw=0.5, label="oscillator 1"); plt.plot(ts, x2, lw=0.5, label="oscillator 2")
plt.legend(); plt.xlabel("t"); plt.show()
```

```output
k_c = 0.05: oscillator 2 has the most energy, 0.5247 of the total 0.5250, at t = 64.40 (oscillator 1 has 0.00030); pi/Delta = 64.37
k_c = 0.01: oscillator 2 has the most energy, 0.5050 of the total 0.5050, at t = 315.73 (oscillator 1 has 0.00001); pi/Delta = 315.72
```

With k_c = 0.05 the second oscillator holds almost all the energy, 0.5247 of the total 0.525 (the total includes the coupling spring, stretched at the start), at t ≈ 64.40, matching π/Δ = 64.37, while the first holds only 0.0003. With k_c = 0.01 the transfer takes about 315.7 time units, nearly five times longer, since Δ ≈ k_c for weak coupling. The plot shows the envelope of one oscillator shrinking exactly as the other's grows.

::: challenge Transfer time [easy]
Write `transfer_time(m, k, kc)` returning the time for the energy to pass completely from one oscillator to the other in two identical oscillators (mass m, spring k) joined by a coupling spring kc.
```python starter
def transfer_time(m, k, kc):
    return math.pi / math.sqrt(kc / m)
```
```python solution
def transfer_time(m, k, kc):
    w1 = math.sqrt(k / m)
    w2 = math.sqrt((k + 2 * kc) / m)
    return math.pi / (w2 - w1)
```
```python test
assert abs(transfer_time(1, 1, 0.05) - math.pi / (math.sqrt(1.1) - 1)) < 1e-9, "The demo's case."
assert abs(transfer_time(1, 1, 1e-6) * 1e-6 - math.pi) < 1e-5, "For very weak coupling, about pi / kc (with m = k = 1)."
assert abs(transfer_time(4, 16, 0.2) - math.pi / (math.sqrt(16.4 / 4) - 2)) < 1e-9, "General masses and springs."
"SUCCESS: You predicted the energy transfer time."
```
Hint: The in-phase mode does not stretch the coupling spring; the out-of-phase mode stretches it by 2x, adding 2k_c to the stiffness. The transfer time is π divided by the difference of the two frequencies.
:::

## 2. A chain of masses: modes become waves

Now line up N equal masses joined by equal springs, with both ends fixed. Each mass feels its two neighbours: m x_j″ = k(x_{j−1} − 2x_j + x_{j+1}). The stiffness matrix is **tridiagonal**, with 2 on the diagonal and −1 beside it. Its eigenvectors are sampled sine waves, x_j = sin(jnπ/(N + 1)) for mode n = 1, …, N, and the frequencies are ω_n = 2ω₀ sin(nπ/(2(N + 1))) with ω₀ = √(k/m).

For the low modes, where n is small compared with N, sin is nearly linear and ω_n ≈ ω₀nπ/(N + 1): the frequencies are evenly spaced, like the harmonics of a string. That is no coincidence: a string is the limit of a chain with ever more, ever smaller masses, as in [a vibrating string](#/notebook-lab?lesson=math-a-vibrating-string). For high modes, where neighbouring masses move nearly opposite, the frequencies bunch up below the maximum 2ω₀. No chain can vibrate faster than that; it is the discreteness of the chain showing.

::: math
\[ m x_j'' = k(x_{j-1} - 2x_j + x_{j+1}), \qquad \text{mode } n: x_j \propto \sin\frac{jn\pi}{N + 1}, \qquad \omega_n = 2\omega_0\sin\frac{n\pi}{2(N + 1)} \]
In code: for N = 10 and ω₀ = 1, find the frequencies with `np.linalg.eigh`, compare with the formula and with the string approximation ω₀nπ/(N + 1), and check that mode 3 is a sampled sine.
:::

Predict before running: what is the highest frequency of the 10-mass chain?

```python type
N = 10
K = 2 * np.eye(N) - np.eye(N, k=1) - np.eye(N, k=-1)
lam, vecs = np.linalg.eigh(K)
omega = np.sqrt(lam)
n = np.arange(1, N + 1)
formula = 2 * np.sin(n * math.pi / (2 * (N + 1)))
for i in (0, 1, 2, 4, 9):
    print(f"mode {n[i]:2d}: eigh {omega[i]:.6f}, formula {formula[i]:.6f}, string approximation {n[i] * math.pi / (N + 1):.6f}")
shape = vecs[:, 2] / np.max(np.abs(vecs[:, 2]))
sine = np.sin(np.arange(1, N + 1) * 3 * math.pi / (N + 1)); sine /= np.max(np.abs(sine))
print(f"mode 3 shape versus sampled sine: largest difference {min(np.abs(shape - sine).max(), np.abs(shape + sine).max()):.2e}")
```

```output
mode  1: eigh 0.284630, formula 0.284630, string approximation 0.285599
mode  2: eigh 0.563465, formula 0.563465, string approximation 0.571199
mode  3: eigh 0.830830, formula 0.830830, string approximation 0.856798
mode  5: eigh 1.309721, formula 1.309721, string approximation 1.427997
mode 10: eigh 1.979643, formula 1.979643, string approximation 2.855993
mode 3 shape versus sampled sine: largest difference 1.55e-15
```

The eigenvalue computation and the formula agree to six decimals for every mode. The lowest modes are close to the string's evenly spaced frequencies (mode 1: 0.2846 against 0.2856), but by mode 5 the chain is 6% below, and the highest mode, at 1.9796, is far below the string's 2.856 and just under the limit 2ω₀. Mode 3's shape matches a sampled sine to rounding error.

::: challenge Chain frequencies [medium]
Write `chain_frequencies(N, m, k)` returning a NumPy array of the N natural frequencies, in increasing order, of N masses m joined by springs k with both ends fixed. Use the formula, not an eigenvalue routine.
```python starter
def chain_frequencies(N, m, k):
    w0 = math.sqrt(k / m)
    return w0 * np.arange(1, N + 1) * math.pi / (N + 1)
```
```python solution
def chain_frequencies(N, m, k):
    w0 = math.sqrt(k / m)
    n = np.arange(1, N + 1)
    return 2 * w0 * np.sin(n * math.pi / (2 * (N + 1)))
```
```python test
assert np.allclose(chain_frequencies(10, 1, 1), omega), "Matches the eigenvalues for N = 10."
_K = 2 * np.eye(25) - np.eye(25, k=1) - np.eye(25, k=-1)
assert np.allclose(chain_frequencies(25, 2.0, 50.0), np.sqrt(np.linalg.eigvalsh(_K) * 50 / 2)), "Matches for 25 masses with m = 2, k = 50."
assert chain_frequencies(1000, 1, 1).max() < 2, "No mode exceeds 2 omega_0."
"SUCCESS: You computed a chain's natural frequencies."
```
Hint: ω_n = 2√(k/m) sin(nπ/(2(N + 1))) for n = 1 to N. The string approximation only works for the lowest modes.
:::

## 3. How fast does a kick travel?

Hit the first mass of a long chain and the disturbance travels along it. How fast? For long waves, the chain behaves like a string with wave speed a·ω₀, where a is the spacing between masses: in units of masses per time, ω₀. But short waves travel more slowly, since their frequencies fall below the straight line ω = ω₀·(wavenumber). A sharp kick contains all wavelengths, so it spreads out as it travels: the long waves race ahead, and the short ones trail behind as a ringing tail. This spreading of a pulse because different wavelengths travel at different speeds is called **dispersion**.

The leading edge of the disturbance, nevertheless, has a definite speed. The response of mass j to a kick at mass 0 involves Bessel functions that are essentially zero until ω₀t ≈ j, so the front moves at one mass per 1/ω₀, the long-wave speed. Behind it the motion is spread over an ever-wider region. The same physics sets the speed of sound in a crystal and explains why a struck metal bar rings with many frequencies.

::: math
\[ \text{long waves: speed } a\,\omega_0; \qquad \text{arrival at mass } j: \ \omega_0 t \approx j; \qquad \text{group velocity } \frac{d\omega}{dq} = a\,\omega_0\cos\frac{qa}2 \le a\,\omega_0 \]
In code: in a chain of 120 masses with ω₀ = 1, give the first mass a sharp velocity kick, record when masses 10, 20, 40 and 80 first move by more than 10⁻³, and measure how wide the disturbance is when its front reaches mass 80.
:::

Predict before running: when does mass 40 start to move noticeably?

```python type
Nc = 120
Kc = 2 * np.eye(Nc) - np.eye(Nc, k=1) - np.eye(Nc, k=-1)
s0 = np.zeros(2 * Nc); s0[Nc] = 1.0
ts = np.linspace(0, 100, 10001)
sol = solve_ivp(lambda t, s: np.concatenate([s[Nc:], -Kc @ s[:Nc]]), (0, 100), s0, t_eval=ts, rtol=1e-9, atol=1e-12)
X = sol.y[:Nc]
for j in (10, 20, 40, 80):
    arrive = ts[np.argmax(np.abs(X[j - 1]) > 1e-3)]
    print(f"mass {j:3d}: first moves by 1e-3 at t = {arrive:6.2f}  (j / omega0 = {j})")
t_front = ts[np.argmax(np.abs(X[79]) > 1e-3)]
snapshot = np.abs(X[:, np.searchsorted(ts, t_front)])
moving = np.nonzero(snapshot > 1e-3)[0]
print(f"when the front reaches mass 80, masses {moving.min() + 1} to {moving.max() + 1} are moving by more than 1e-3")
plt.imshow(np.abs(X) > 1e-3, aspect="auto", origin="lower", extent=[0, 100, 1, Nc]); plt.xlabel("t"); plt.ylabel("mass"); plt.show()
```

```output
mass  10: first moves by 1e-3 at t =   6.08  (j / omega0 = 10)
mass  20: first moves by 1e-3 at t =  15.03  (j / omega0 = 20)
mass  40: first moves by 1e-3 at t =  33.81  (j / omega0 = 40)
mass  80: first moves by 1e-3 at t =  72.36  (j / omega0 = 80)
when the front reaches mass 80, masses 1 to 80 are moving by more than 1e-3
```

Each mass starts to move a little before t = j: mass 10 at about t = 6.1, mass 20 at 15.0, mass 40 at 33.8 and mass 80 at 72.4, so the front advances at almost exactly one mass per unit time, with the threshold crossed slightly early because the front has a small precursor. When the front reaches mass 80, every mass behind it, from 1 to 80, is still moving, a long ringing tail of slower short waves. The picture shows the sharp diagonal front of the wave, with motion everywhere behind it.

## 4. Falling into step: synchronisation

The oscillators so far had identical frequencies and linear coupling. Real ones, such as heart pacemaker cells, fireflies, clocks or the generators of a power grid, have slightly different natural rates, and their coupling is nonlinear. The **Kuramoto model** keeps only what matters: oscillator i has a phase θᵢ advancing at its own natural rate ωᵢ, plus a pull towards the others, θᵢ′ = ωᵢ + (K/N)Σⱼ sin(θⱼ − θᵢ). The **order parameter** r = |(1/N)Σⱼ e^{iθⱼ}| measures the synchrony: near 0 when the phases are scattered, 1 when they move as one.

Kuramoto found that nothing happens until the coupling K passes a **critical value** K_c = 2/(πg(0)), set by the spread of natural frequencies: g(0) is the density of rates at their centre. For normally distributed rates with standard deviation σ that is K_c = σ√(8/π) ≈ 1.6σ. Above K_c, a growing cluster of oscillators locks together and r rises steadily. It is a **phase transition**, like water freezing, arising from oscillators that each only feel a pull.

::: math
\[ \theta_i' = \omega_i + \frac KN\sum_j \sin(\theta_j - \theta_i) = \omega_i + K r\sin(\psi - \theta_i), \qquad r e^{i\psi} = \frac1N\sum_j e^{i\theta_j}, \qquad K_c = \frac{2}{\pi g(0)} \]
In code: simulate 1,000 oscillators with natural rates from a normal distribution, rescaled to have exactly σ = 1, for coupling strengths from 0.5 to 5, using the mean-field form, and print the average order parameter after the start-up.
:::

Predict before running: with K = 1, below the critical value of about 1.6, what will the order parameter be?

```python type
rng = np.random.default_rng(7)
Nk = 1000
w_nat = rng.standard_normal(Nk)
w_nat = (w_nat - w_nat.mean()) / w_nat.std()
theta_start = rng.uniform(0, 2 * math.pi, Nk)
Kc = math.sqrt(8 / math.pi)
print(f"critical coupling K_c = sqrt(8/pi) = {Kc:.3f}")
dt = 0.02
for Kk in (0.5, 1.0, 1.5, 2.0, 3.0, 5.0):
    th = theta_start.copy()
    rs = []
    for step in range(10000):
        z = np.mean(np.exp(1j * th))
        th = th + dt * (w_nat + Kk * abs(z) * np.sin(np.angle(z) - th))
        if step >= 5000:
            rs.append(abs(z))
    locked = np.mean(np.abs(w_nat) < Kk * np.mean(rs))
    print(f"K = {Kk:3.1f}: order parameter r = {np.mean(rs):.3f}; fraction of oscillators able to lock {locked:.2f}")
```

```output
critical coupling K_c = sqrt(8/pi) = 1.596
K = 0.5: order parameter r = 0.038; fraction of oscillators able to lock 0.03
K = 1.0: order parameter r = 0.067; fraction of oscillators able to lock 0.08
K = 1.5: order parameter r = 0.311; fraction of oscillators able to lock 0.38
K = 2.0: order parameter r = 0.715; fraction of oscillators able to lock 0.84
K = 3.0: order parameter r = 0.925; fraction of oscillators able to lock 1.00
K = 5.0: order parameter r = 0.978; fraction of oscillators able to lock 1.00
```

Well below the critical value, at K = 0.5 and 1.0, the order parameter stays small, 0.04 and 0.07, not far from what 1,000 random phases give by chance (about 1/√1000 ≈ 0.03). At K = 1.5, just below K_c ≈ 1.596, it is already 0.31: with finitely many oscillators the transition is rounded off near K_c instead of perfectly sharp. At K = 2 a large locked cluster has formed, r = 0.72, and r climbs towards 1 as K increases: 0.93 at K = 3 and 0.98 at K = 5, with every oscillator locked. An oscillator can lock when its natural rate differs from the average by less than Kr, the strength of the collective pull, which the last column counts.

::: challenge The order parameter [easy]
Write `order_parameter(phases)` returning r = |(1/N)Σ e^{iθⱼ}| for a list or array of phases in radians.
```python starter
def order_parameter(phases):
    return float(np.std(phases))
```
```python solution
def order_parameter(phases):
    return float(abs(np.mean(np.exp(1j * np.asarray(phases, float)))))
```
```python test
assert abs(order_parameter([0.3] * 10) - 1) < 1e-12, "All in step: r = 1."
assert order_parameter([0, math.pi]) < 1e-12, "Two opposite phases cancel: r = 0."
assert order_parameter(np.linspace(0, 2 * math.pi, 100, endpoint=False)) < 1e-12, "Evenly spread phases cancel."
assert abs(order_parameter([0, math.pi / 2]) - math.sqrt(2) / 2) < 1e-12, "Two phases a quarter turn apart: r = cos(45 deg)."
"SUCCESS: You measured synchrony."
```
Hint: Treat each phase as a unit vector e^{iθ} in the complex plane, average them, and take the length of the average.
:::

## 5. Frequencies that refuse to cross

Take two different oscillators, one with a fixed frequency and one that can be tuned, and couple them weakly. Without coupling, their frequencies are independent, and as the tunable one is adjusted, the two frequencies simply cross. With coupling, they never do: as they approach each other they bend apart, leaving a gap at the closest point whose size is proportional to the coupling strength. This is an **avoided crossing**. Across it, the modes swap identities: on one side the low-frequency mode is mostly the first oscillator, on the other side it is mostly the second.

Avoided crossings are everywhere that coupled systems are tuned. In quantum mechanics, energy levels of interacting states repel in exactly this way; in engineering, the vibration modes of a structure exchange shapes as a design parameter changes, which can surprise anyone tracking a mode by its frequency alone. Measuring the minimum gap is a standard way to measure how strongly two systems are coupled.

::: math
\[ K = \begin{pmatrix} k_1 + k_c & -k_c \\ -k_c & k_2 + k_c \end{pmatrix}, \quad \omega^2 = \text{eigenvalues of } K/m, \qquad \min(\omega_+ - \omega_-) \approx \frac{k_c}{\omega} \text{ at } k_2 = k_1 \]
In code: with m = 1, k₁ = 1 and k_c = 0.02, sweep k₂ from 0.8 to 1.2, find both frequencies and the minimum gap, and print how much of the lower mode's motion belongs to mass 1 at k₂ = 0.9, 1 and 1.1.
:::

Predict before running: at k₂ = 0.9, is the lower-frequency mode mostly mass 1 or mostly mass 2?

```python type
k1, kc2 = 1.0, 0.02
k2s = np.linspace(0.8, 1.2, 4001)
low, high = [], []
for k2 in k2s:
    w2 = np.linalg.eigvalsh(np.array([[k1 + kc2, -kc2], [-kc2, k2 + kc2]]))
    low.append(math.sqrt(w2[0])); high.append(math.sqrt(w2[1]))
low, high = np.array(low), np.array(high)
i = int(np.argmin(high - low))
print(f"minimum gap {high[i] - low[i]:.5f} at k2 = {k2s[i]:.4f}; coupling estimate kc/omega = {kc2:.5f}")
for k2 in (0.9, 1.0, 1.1):
    lam, vec = np.linalg.eigh(np.array([[k1 + kc2, -kc2], [-kc2, k2 + kc2]]))
    print(f"k2 = {k2}: lower mode frequency {math.sqrt(lam[0]):.4f}, share of motion in mass 1: {vec[0, 0] ** 2:.3f}")
plt.plot(k2s, low, label="lower mode"); plt.plot(k2s, high, label="upper mode")
plt.plot(k2s, np.sqrt(k2s + kc2), "k:", lw=0.8); plt.axhline(math.sqrt(k1 + kc2), color="k", ls=":", lw=0.8)
plt.legend(); plt.xlabel("k2"); plt.ylabel("frequency"); plt.show()
```

```output
minimum gap 0.01980 at k2 = 1.0004; coupling estimate kc/omega = 0.02000
k2 = 0.9: lower mode frequency 0.9572, share of motion in mass 1: 0.036
k2 = 1.0: lower mode frequency 1.0000, share of motion in mass 1: 0.500
k2 = 1.1: lower mode frequency 1.0080, share of motion in mass 1: 0.964
```

The two frequencies come closest at k₂ = 1, where the gap is 0.0198, almost exactly k_c/ω = 0.02; the dotted lines, the uncoupled frequencies, cross there, but the coupled curves bend away from each other. At k₂ = 0.9, the lower mode is almost entirely mass 2 (mass 1's share is under 4%); at k₂ = 1.1 it is almost entirely mass 1 (over 96%); and exactly at the crossing it is shared equally. Following the "lower mode" across the gap, its character changes completely while its frequency changes smoothly.

## Reference: coupled oscillators

- Two identical oscillators with coupling k_c: modes at √(k/m) and √((k + 2k_c)/m); energy transfers completely in π/(ω₂ − ω₁).
- Chain of N masses, fixed ends: modes sin(jnπ/(N + 1)), frequencies 2ω₀ sin(nπ/(2(N + 1))) ≤ 2ω₀; low modes approximate a string.
- A kick travels at the long-wave speed aω₀ and disperses into a ringing tail.
- Kuramoto: θᵢ′ = ωᵢ + Kr sin(ψ − θᵢ); synchrony appears above K_c = 2/(πg(0)); measure with r = |mean e^{iθ}|.
- Coupled systems tuned through each other show avoided crossings: a gap proportional to the coupling, and modes that swap character.

As a transfer task, model the Huygens clocks as two pendulums of slightly different lengths, 0.994 m and 1.000 m, coupled through a beam with a weak spring constant. Find the coupling at which their two frequencies show a clear avoided crossing as you vary the first length, and simulate energy transfer at the crossing point. Then add a Kuramoto-style phase model for 10 clocks with lengths spread by 0.5% and find the coupling needed for all to lock. The next lesson looks at all of these motions in one picture: phase space.
