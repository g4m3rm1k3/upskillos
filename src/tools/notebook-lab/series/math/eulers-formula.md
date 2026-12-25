# Euler's formula

A guitar string, a pendulum, an AC mains supply and a spring with a damper all move in waves that rise and fall, often while dying away. Describing them with sines and cosines works, but every calculation drags along angle-sum identities. Engineers and physicists instead write those motions as exponentials with an imaginary exponent, e^{iωt}, and the trigonometry turns into the exponent rules you already know. The bridge is **Euler's formula**, e^{iθ} = cos θ + i sin θ.

That formula looks like a definition pulled from nowhere. It is not. This lesson gives three independent reasons it has to be true: the exponent rule, the power series for eˣ, and the fact that eˣ is its own derivative. Then you will use it to write damped oscillations in one line and to recover the trig identities without memorising them.

Prerequisites: [the complex plane and polar form](#/notebook-lab?lesson=math-the-complex-plane), [exponential change](#/notebook-lab?lesson=math-exponential-change) and [the derivative appears](#/notebook-lab?lesson=math-the-derivative-appears). Run the demos in order: the first one imports the libraries the rest use.

## 1. The exponent rule points the way

The previous lesson showed that unit complex numbers multiply by adding their angles: (cos α + i sin α)(cos β + i sin β) = cos(α + β) + i sin(α + β). Write E(θ) for cos θ + i sin θ. The rule says E(α) E(β) = E(α + β), and also E(0) = 1. Which familiar function turns addition inside into multiplication outside, and gives 1 at 0? Exponentials: e^a e^b = e^{a+b} and e⁰ = 1.

So E(θ) behaves exactly like an exponential of something proportional to θ. Which something? Differentiate E at θ = 0: the derivative of cos θ + i sin θ is −sin θ + i cos θ, which at 0 is i. An exponential e^{kθ} has derivative k at 0. So k = i, and E(θ) = e^{iθ}. Leonhard Euler published this in 1748. Python's `cmath.exp` computes the exponential of a complex number, so you can check the claim directly.

::: math
\[ e^{i\theta} = \cos\theta + i\sin\theta, \qquad e^{i\alpha}\,e^{i\beta} = e^{i(\alpha+\beta)}, \qquad |e^{i\theta}| = 1 \]
- $\theta$: an angle in radians. $e^{i\theta}$ is the point on the unit circle at angle θ.
- Every complex number in polar form is $z = r e^{i\theta}$.
In code: compare `cmath.exp(1j * theta)` with cos θ + i sin θ at several angles, and check the exponent rule.
:::

Predict before running: what is e^{iπ}? The point on the unit circle at angle π is where?

```python type
import math
import cmath
import numpy as np
import matplotlib.pyplot as plt

for theta in [0, math.pi / 6, math.pi / 2, math.pi, 2.5]:
    lhs = cmath.exp(1j * theta)
    rhs = complex(math.cos(theta), math.sin(theta))
    print(f"theta = {theta:.4f}: e^(i theta) = {lhs:.6f}, cos + i sin = {rhs:.6f}, |e^(i theta)| = {abs(lhs):.6f}")
a, b = 0.7, 1.9
print("e^(ia) e^(ib) =", cmath.exp(1j * a) * cmath.exp(1j * b), "  e^(i(a+b)) =", cmath.exp(1j * (a + b)))
print("e^(i pi) + 1 =", cmath.exp(1j * math.pi) + 1)
```

```output
theta = 0.0000: e^(i theta) = 1.000000+0.000000j, cos + i sin = 1.000000+0.000000j, |e^(i theta)| = 1.000000
theta = 0.5236: e^(i theta) = 0.866025+0.500000j, cos + i sin = 0.866025+0.500000j, |e^(i theta)| = 1.000000
theta = 1.5708: e^(i theta) = 0.000000+1.000000j, cos + i sin = 0.000000+1.000000j, |e^(i theta)| = 1.000000
theta = 3.1416: e^(i theta) = -1.000000+0.000000j, cos + i sin = -1.000000+0.000000j, |e^(i theta)| = 1.000000
theta = 2.5000: e^(i theta) = -0.801144+0.598472j, cos + i sin = -0.801144+0.598472j, |e^(i theta)| = 1.000000
e^(ia) e^(ib) = (-0.8568887533689471+0.5155013718214644j)   e^(i(a+b)) = (-0.8568887533689471+0.5155013718214645j)
e^(i pi) + 1 = 1.2246467991473532e-16j
```

At every angle the two sides agree, and every value has modulus 1. At θ = π the point is −1 on the real axis, so e^{iπ} + 1 = 0, up to a rounding error of about 10⁻¹⁶ in the imaginary part. That equation, linking e, i, π, 1 and 0, is often called the most beautiful in mathematics. It is just the statement that half a turn around the unit circle lands on −1.

## 2. The power series agrees

[Exponential change](#/notebook-lab?lesson=math-exponential-change) defined eˣ by its growth. Another standard description is an infinite sum, the **power series** eˣ = 1 + x + x²/2! + x³/3! + …, where n! ("n factorial") is 1 × 2 × … × n. The terms shrink fast because n! grows much faster than xⁿ, so adding the first twenty or so terms gives eˣ to full precision. A later lesson derives this series; here, use it as a recipe that works for any number you can square and add, including complex ones.

Put x = iθ. The powers of i cycle: i, −1, −i, 1, i, …. So the even-numbered terms are real, 1 − θ²/2! + θ⁴/4! − …, and the odd-numbered terms are i times θ − θ³/3! + θ⁵/5! − …. Those two sums are the power series of cos θ and sin θ. So the series also says e^{iθ} = cos θ + i sin θ, by a completely different route from section 1.

::: math
\[ e^{x} = \sum_{n=0}^{\infty} \frac{x^n}{n!}, \qquad e^{i\theta} = \underbrace{\Big(1 - \frac{\theta^2}{2!} + \frac{\theta^4}{4!} - \dots\Big)}_{\cos\theta} + i\,\underbrace{\Big(\theta - \frac{\theta^3}{3!} + \frac{\theta^5}{5!} - \dots\Big)}_{\sin\theta} \]
- $n! = 1\cdot 2 \cdots n$, with $0! = 1$.
- The terms $\theta^n/n!$ shrink to zero for any θ, so the sums converge.
In code: add the first n terms of the series at θ = 2 for growing n, watch the partial sums approach cos 2 + i sin 2, and plot their path.
:::

Predict before running: the first two terms are 1 + iθ. With θ = 2, where is that point compared with the unit circle?

```python type
theta = 2.0
target = cmath.exp(1j * theta)
partial = 0
term = 1 + 0j
path = [0j]
for n in range(16):
    partial += term
    path.append(partial)
    if n in (1, 3, 5, 9, 15):
        print(f"{n + 1:2d} terms: {partial:.8f}, error {abs(partial - target):.2e}")
    term = term * (1j * theta) / (n + 1)
print("target cos 2 + i sin 2:", f"{target:.8f}")
path = np.array(path)
circle = np.exp(1j * np.linspace(0, 2 * np.pi, 200))
fig, ax = plt.subplots(figsize=(5, 5))
ax.plot(circle.real, circle.imag, color="gray", linewidth=0.8, label="unit circle")
ax.plot(path.real, path.imag, "-o", markersize=3, label="partial sums")
ax.plot(target.real, target.imag, "*", markersize=12, label="e^(2i)")
ax.set(xlabel="real part", ylabel="imaginary part", title="Adding the terms of the series for e^(2i)")
ax.set_aspect("equal")
ax.legend(loc="lower left")
fig.tight_layout()
plt.show()
```

```output
 2 terms: 1.00000000+2.00000000j, error 1.79e+00
 4 terms: -1.00000000+0.66666667j, error 6.32e-01
 6 terms: -0.33333333+0.93333333j, error 8.62e-02
10 terms: -0.41587302+0.90934744j, error 2.78e-04
16 terms: -0.41614684+0.90929743j, error 3.11e-09
target cos 2 + i sin 2: -0.41614684+0.90929743j
```

Two terms give 1 + 2i, far outside the unit circle. Each new term is the previous one times iθ/(n + 1): turned a quarter turn and shrunk. So the partial sums spiral in toward the target, and by sixteen terms the error is below 10⁻⁸. The code never computes a power or a factorial directly; updating `term` from the previous term avoids huge intermediate numbers.

::: challenge Series for e to the i theta [easy]
Write `exp_i(theta, n_terms)` returning the sum of the first `n_terms` terms of the power series for e^{iθ}, as a Python complex number. Do not call `cmath.exp`, `math.cos` or `math.sin`: build each term from the previous one.
```python starter
def exp_i(theta, n_terms):
    total = 0
    term = 1
    for n in range(n_terms):
        total += term
        term = term * theta / (n + 1)
    return total
```
```python solution
def exp_i(theta, n_terms):
    total = 0j
    term = 1 + 0j
    for n in range(n_terms):
        total += term
        term = term * (1j * theta) / (n + 1)
    return total
```
```python test
assert "cmath.exp" not in _source and "cos(" not in _source and "sin(" not in _source, "Build the series yourself, without exp, cos or sin."
assert exp_i(2.0, 1) == 1, "One term: just 1."
assert abs(exp_i(2.0, 2) - (1 + 2j)) < 1e-12, "Two terms: 1 + i theta. Multiply each term by i * theta, not theta."
assert abs(exp_i(2.0, 3) - (1 + 2j - 2)) < 1e-12, "Three terms: 1 + 2i + (2i)^2/2 = -1 + 2i."
assert abs(exp_i(math.pi, 30) - (-1)) < 1e-12, "Thirty terms at pi: -1."
assert abs(exp_i(0.5, 25) - complex(math.cos(0.5), math.sin(0.5))) < 1e-14, "With enough terms the sum matches cos + i sin."
"SUCCESS: You computed e^(i theta) from its series and watched it land on the unit circle."
```
Hint: The starter multiplies by θ, which gives e^θ, a real exponential. Multiply each term by `1j * theta / (n + 1)` instead.
:::

## 3. Velocity at right angles: why it moves in a circle

A third reason, closest to physics. Let a point move as z(t) = e^{it}. The derivative of e^{kt} is k e^{kt}, so the velocity is z′(t) = i e^{it} = i z(t). Multiplying by i turns a vector 90°, so at every moment the velocity is the position turned a quarter turn, and it has the same length, 1. A velocity always perpendicular to the line from the centre never moves you closer or farther: it carries you around a circle at unit speed. After time t you have travelled an arc of length t on the unit circle, which is exactly the angle t in radians.

You can watch this happen by stepping the rule z ← z + i z Δt in small time steps, the simplest way to simulate a motion from its velocity. Each step moves along the tangent, which drifts slightly outward from the circle, so the simulated point spirals out a little. Smaller steps drift less. The exact rule, multiplying by e^{iΔt} each step, stays on the circle forever, because every factor has modulus 1.

::: math
\[ \frac{d}{dt}\,e^{it} = i\,e^{it}, \qquad z_{k+1} = z_k + i z_k\,\Delta t = (1 + i\Delta t)\,z_k, \qquad |1 + i\Delta t| = \sqrt{1 + \Delta t^2} > 1 \]
- Each simple step multiplies the length by a little more than 1, so the path spirals outward.
- The exact step multiplies by $e^{i\Delta t}$, whose modulus is exactly 1.
In code: step around the circle for one full turn, 2π seconds, with two step sizes and with the exact rotation, and compare the final radius.
:::

Predict before running: with Δt = 0.1, about 63 steps make one turn. Each multiplies the radius by √1.01 ≈ 1.005. Roughly what radius do you expect after one turn?

```python type
fig, ax = plt.subplots(figsize=(5, 5))
for dt in [0.1, 0.01]:
    steps = round(2 * math.pi / dt)
    z = 1 + 0j
    pts = [z]
    for _ in range(steps):
        z = z + 1j * z * dt
        pts.append(z)
    pts = np.array(pts)
    print(f"simple steps dt = {dt}: radius after one turn {abs(z):.5f}")
    ax.plot(pts.real, pts.imag, label=f"z += i z dt, dt = {dt}")
z = 1 + 0j
turn = cmath.exp(1j * 0.1)
for _ in range(63):
    z = z * turn
print(f"exact rotation steps: radius after 63 steps {abs(z):.15f}")
circle = np.exp(1j * np.linspace(0, 2 * np.pi, 200))
ax.plot(circle.real, circle.imag, "--", color="gray", label="unit circle")
ax.set(xlabel="real part", ylabel="imaginary part", title="Velocity = i times position traces a circle")
ax.set_aspect("equal")
ax.legend(loc="lower left", fontsize=8)
fig.tight_layout()
plt.show()
```

```output
simple steps dt = 0.1: radius after one turn 1.36812
simple steps dt = 0.01: radius after one turn 1.03190
exact rotation steps: radius after 63 steps 1.000000000000004
```

With Δt = 0.1 the simple steps end about 37% outside the circle; with Δt = 0.01, under 4%. The rule is right, and the error comes only from stepping along straight tangents. Multiplying by e^{0.1i} each step keeps the radius at 1 to about fourteen decimal places. This is a first look at why simulation methods that respect a motion's geometry are preferred for long runs, a theme of the later differential-equations lessons.

## 4. Damped oscillation in one line

Now combine growth and rotation. For a complex number s = σ + iω, the exponent rule gives e^{st} = e^{σt} e^{iωt}. The first factor is a real exponential that shrinks if σ is negative. The second spins around the unit circle at ω radians per second. So e^{st} spirals inward, and its real part, e^{σt} cos ωt, is a wave whose swings die away.

In [complex numbers](#/notebook-lab?lesson=math-complex-numbers), a lightly damped spring had characteristic roots p ± qi. Its motion is the real part of a combination of e^{(p+qi)t}: x(t) = e^{pt}(A cos qt + B sin qt). The real part p of the root is the decay rate and the imaginary part q is the angular frequency. The pair of roots, which looked like an algebraic curiosity, is the motion's decay and its rhythm, packed into one complex number.

::: math
\[ e^{(\sigma + i\omega)t} = e^{\sigma t}\big(\cos\omega t + i\sin\omega t\big), \qquad x(t) = e^{pt}\big(A\cos qt + B\sin qt\big) \]
- $\sigma$ (or p): decay rate in 1/s, negative for decay; $\omega$ (or q): angular frequency in rad/s.
- A and B are set by the starting position and velocity.
In code: compute the roots for the light-damping spring of the previous lesson, build the motion from the complex exponential, and check it against a direct step-by-step simulation of the spring.
:::

Predict before running: the roots were −0.2 ± 4.996i. Roughly how long does the amplitude take to fall to e⁻¹ ≈ 37% of its start?

```python type
m, c, k = 1.0, 0.4, 25.0
s = (-c + cmath.sqrt(c * c - 4 * m * k)) / (2 * m)
p, q = s.real, s.imag
print(f"root s = {s:.4f}: decay rate p = {p:.4f} 1/s, frequency q = {q:.4f} rad/s, time constant {-1 / p:.1f} s")
x0 = 1.0
A, B = x0, -p * x0 / q
t = np.linspace(0, 10, 2001)
x_formula = np.real((A - 1j * B) * np.exp(s * t))
x, v, dt = x0, 0.0, t[1] - t[0]
x_sim = [x]
for _ in range(len(t) - 1):
    a = (-c * v - k * x) / m
    v += a * dt
    x += v * dt
    x_sim.append(x)
print(f"largest difference between formula and simulation: {np.max(np.abs(x_formula - np.array(x_sim))):.4f}")
fig, ax = plt.subplots(figsize=(7, 3.5))
ax.plot(t, x_formula, label="Re[(A - iB) e^(st)]")
ax.plot(t, np.exp(p * t), "--", color="gray", label="envelope e^(pt)")
ax.plot(t, -np.exp(p * t), "--", color="gray")
ax.set(xlabel="time (s)", ylabel="position (m)", title="A damped spring as the real part of a complex exponential")
ax.legend()
fig.tight_layout()
plt.show()
```

```output
root s = -0.2000+4.9960j: decay rate p = -0.2000 1/s, frequency q = 4.9960 rad/s, time constant 5.0 s
largest difference between formula and simulation: 0.0125
```

The decay rate is −0.2 per second, so the amplitude falls to 37% after 1/0.2 = 5 seconds, the **time constant**. The frequency is about 4.996 rad/s, slightly below the undamped 5. The formula and the step-by-step simulation agree to within about a hundredth of a metre, the size of error the simple simulation makes over ten seconds. Writing (A − iB)e^{st} and taking the real part gives A e^{pt} cos qt + B e^{pt} sin qt, which you can check by expanding.

::: challenge Damped spring released from rest [medium]
A spring with mass `m`, damping `c` and stiffness `k` is pulled to position `x0` and released from rest (velocity 0). Assume it is underdamped (c² < 4mk). Write `released(m, c, k, x0, t)` returning its position at time `t` as a float, using x(t) = e^{pt}(A cos qt + B sin qt) with p + qi the root of m r² + c r + k = 0 that has positive imaginary part, A = x0 and B = −p·x0/q. Raise `ValueError` if the spring is not underdamped.
```python starter
def released(m, c, k, x0, t):
    q = math.sqrt(k / m)
    return x0 * math.cos(q * t)
```
```python solution
def released(m, c, k, x0, t):
    disc = c * c - 4 * m * k
    if disc >= 0:
        raise ValueError("not underdamped")
    p = -c / (2 * m)
    q = math.sqrt(-disc) / (2 * m)
    A, B = x0, -p * x0 / q
    return float(math.exp(p * t) * (A * math.cos(q * t) + B * math.sin(q * t)))
```
```python test
assert math.isclose(released(1, 0.4, 25, 1.0, 0), 1.0), "At t = 0 the position is x0."
assert math.isclose(released(1, 0, 25, 2.0, math.pi / 5), -2.0), "No damping: after half a period (pi/5 s at 5 rad/s) it is at -x0."
assert math.isclose(released(1, 0.4, 25, 1.0, 5.0), 0.3613552, rel_tol=1e-6), "With damping 0.4, use p = -0.2 and q = sqrt(99.84)/2, and include the decay factor e^(pt)."
_h = 1e-6
_v0 = (released(2, 1, 50, 0.5, _h) - released(2, 1, 50, 0.5, 0)) / _h
assert abs(_v0) < 1e-4, "Released from rest: the starting velocity must be 0, which is what B = -p x0 / q ensures."
for _args in [(1, 10, 25, 1, 0), (1, 12, 25, 1, 0)]:
    try:
        released(*_args)
    except ValueError:
        pass
    else:
        assert False, "Critically damped or overdamped springs must raise ValueError."
"SUCCESS: You wrote a damped oscillation from the real and imaginary parts of one complex root."
```
Hint: The root is p + qi with p = −c/(2m) and q = √(4mk − c²)/(2m). Check the discriminant first, then return e^{pt}(A cos qt + B sin qt).
:::

## 5. Trigonometry from exponentials

Euler's formula also runs backwards. Add e^{iθ} = cos θ + i sin θ and e^{−iθ} = cos θ − i sin θ: the sines cancel, leaving cos θ = (e^{iθ} + e^{−iθ})/2. Subtract instead, and sin θ = (e^{iθ} − e^{−iθ})/(2i). With these, trig identities become algebra with exponents, and you no longer need to remember them.

For example, square the cosine: cos²θ = (e^{2iθ} + 2 + e^{−2iθ})/4 = 1/2 + (1/2)cos 2θ. That is the power-reduction identity from [trig identities](#/notebook-lab?lesson=math-trig-identities), derived in one line. The same move is how signal-processing engineers see that multiplying two waves produces waves at the sum and difference of their frequencies, the idea behind radio tuning and the beats you hear when two notes are almost in tune.

::: math
\[ \cos\theta = \frac{e^{i\theta} + e^{-i\theta}}{2}, \qquad \sin\theta = \frac{e^{i\theta} - e^{-i\theta}}{2i}, \qquad \cos^2\theta = \tfrac12 + \tfrac12\cos 2\theta \]
- $\cos A\cos B = \tfrac12\cos(A-B) + \tfrac12\cos(A+B)$ follows the same way: the product of two waves is two waves.
In code: check the two formulas numerically, then multiply a 440 Hz wave by a 444 Hz wave and compare with the sum-and-difference form.
:::

Predict before running: multiplying waves at 440 Hz and 444 Hz gives waves at which two frequencies?

```python type
theta = 1.234
print("cos via exponentials:", (cmath.exp(1j * theta) + cmath.exp(-1j * theta)) / 2, " math.cos:", math.cos(theta))
print("sin via exponentials:", (cmath.exp(1j * theta) - cmath.exp(-1j * theta)) / 2j, " math.sin:", math.sin(theta))
t = np.linspace(0, 0.5, 20001)
product = np.cos(2 * np.pi * 440 * t) * np.cos(2 * np.pi * 444 * t)
sum_form = 0.5 * np.cos(2 * np.pi * 4 * t) + 0.5 * np.cos(2 * np.pi * 884 * t)
print("largest difference between the product and the sum form:", np.max(np.abs(product - sum_form)))
```

```output
cos via exponentials: (0.33046510807172985+0j)  math.cos: 0.33046510807172985
sin via exponentials: (0.9438182093746337+0j)  math.sin: 0.9438182093746337
largest difference between the product and the sum form: 2.2776225350185086e-13
```

Both formulas match `math.cos` and `math.sin`, with an imaginary part of zero, as they must for real θ. The product of the 440 Hz and 444 Hz waves is exactly half a 4 Hz wave plus half an 884 Hz wave, the difference and sum of the frequencies. The slow 4 Hz part is the wobble you hear as beats when two instruments are slightly out of tune.

::: challenge Product of two waves [hard]
Write `wave_product(f1, f2)` for two waves cos(2π f₁ t) and cos(2π f₂ t). Return a sorted list of `(frequency, amplitude)` pairs describing their product as a sum of cosine waves, using cos A cos B = ½cos(A − B) + ½cos(A + B). Frequencies must be non-negative (cos is even, so a negative frequency is the same wave as its positive). If the two parts have the same frequency, combine them into one pair with the amplitudes added. A wave of frequency 0 is a constant.
```python starter
def wave_product(f1, f2):
    return [(f1 - f2, 0.5), (f1 + f2, 0.5)]
```
```python solution
def wave_product(f1, f2):
    parts = {}
    for f in (abs(f1 - f2), f1 + f2):
        parts[f] = parts.get(f, 0) + 0.5
    return sorted(parts.items())
```
```python test
assert wave_product(444, 440) == [(4, 0.5), (884, 0.5)], "444 and 440 Hz: half a 4 Hz wave plus half an 884 Hz wave."
assert wave_product(440, 444) == [(4, 0.5), (884, 0.5)], "Order must not matter: use the absolute difference, since cos is even."
assert wave_product(50, 50) == [(0, 0.5), (100, 0.5)], "A wave times itself: a constant 1/2 plus half a wave at double frequency, as in cos^2."
assert wave_product(0, 0) == [(0, 1.0)], "Two constants of 1: the parts share frequency 0, so combine them into amplitude 1."
_t = np.linspace(0, 1, 1001)
_lhs = np.cos(2 * np.pi * 3 * _t) * np.cos(2 * np.pi * 7 * _t)
_rhs = sum(a * np.cos(2 * np.pi * f * _t) for f, a in wave_product(3, 7))
assert np.allclose(_lhs, _rhs), "Your parts must add up to the product at every time."
"SUCCESS: You split a product of waves into its sum and difference frequencies."
```
Hint: The parts are at |f₁ − f₂| and f₁ + f₂, each with amplitude ½. Use a dictionary keyed by frequency so equal frequencies add their amplitudes, then return `sorted(parts.items())`.
:::

## Reference: Euler's formula

- e^{iθ} = cos θ + i sin θ: the point on the unit circle at angle θ (radians); any complex number is r e^{iθ}.
- Three reasons: the exponent rule matches angle addition; the power series splits into the cos and sin series; d/dt e^{it} = i e^{it} is circular motion.
- e^{iπ} + 1 = 0: half a turn lands on −1.
- e^{(σ+iω)t} = e^{σt}(cos ωt + i sin ωt): decay times rotation. A damped spring's root p + qi gives decay rate p and frequency q.
- cos θ = (e^{iθ} + e^{−iθ})/2 and sin θ = (e^{iθ} − e^{−iθ})/(2i) turn trig identities into exponent algebra.

As a transfer task, use the exponential forms to show that sin²θ = ½ − ½cos 2θ, then check it numerically at three angles. The next lesson uses e^{iθ} to find all n of the n-th roots of any number, which sit evenly around a circle.
