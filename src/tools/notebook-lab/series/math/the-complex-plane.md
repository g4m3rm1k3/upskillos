# The complex plane and polar form

Two wind vanes read 350° and 10°. What is the average wind direction? Adding and halving gives 180°, due south, when the wind is plainly blowing from about north. A robot turns 50° and then 30°, each time scaling its step by some factor. Where does it end up facing? Angles wrap around, and arithmetic that ignores the wrap gives nonsense. Complex numbers handle the wrap automatically, once you describe each one by a length and an angle instead of two parts.

In [complex numbers](#/notebook-lab?lesson=math-complex-numbers) you saw that multiplying by cos φ + i sin φ rotates by φ. This lesson makes that exact: every complex number has a size and a direction, and multiplying two of them multiplies the sizes and adds the directions. You will prove it from the angle-sum identities, use it to take powers quickly, and average angles correctly.

Prerequisites: [complex numbers](#/notebook-lab?lesson=math-complex-numbers), [trig identities](#/notebook-lab?lesson=math-trig-identities) and [inverse trig and atan2](#/notebook-lab?lesson=math-inverse-trig-and-atan2). Run the demos in order: the first one imports the libraries the rest use.

## 1. Every complex number is a point with a length and an angle

Draw a horizontal axis for the real part and a vertical axis for the imaginary part. The number a + bi is the point (a, b). This picture is the **complex plane**, also called an Argand diagram after Jean-Robert Argand, who popularised it around 1806. Its horizontal axis holds the ordinary real numbers; its vertical axis holds the purely imaginary numbers.

A point can also be located by how far it is from 0 and which direction it lies in. The distance is the modulus |z| = √(a² + b²), from the previous lesson. The direction is the angle from the positive real axis, measured anticlockwise, called the **argument** of z and written arg z. Computing it needs care with quadrants, which is exactly what `atan2(b, a)` from [inverse trig and atan2](#/notebook-lab?lesson=math-inverse-trig-and-atan2) is for. Python's `cmath.phase(z)` calls it for you and returns an angle in radians from −π to π.

::: math
\[ |z| = \sqrt{a^2+b^2}, \qquad \arg z = \operatorname{atan2}(b, a) \in (-\pi, \pi] \]
- The round bracket means −π itself is excluded and the square bracket means π is included; −1 has argument π.
- 0 has modulus 0 and no meaningful argument; Python returns 0.0 for it.
In code: compute the modulus and argument of one point in each quadrant, and plot them.
:::

Predict before running: what is the argument of −1 − i, in degrees? The point is in the lower left.

```python type
import math
import cmath
import numpy as np
import matplotlib.pyplot as plt

points = [3 + 4j, -1 + 1j, -1 - 1j, 2 - 2j, -1 + 0j]
for z in points:
    print(f"z = {z}: |z| = {abs(z):.4f}, arg z = {cmath.phase(z):+.4f} rad = {math.degrees(cmath.phase(z)):+.1f} deg")
fig, ax = plt.subplots(figsize=(5, 5))
for z in points:
    ax.plot([0, z.real], [0, z.imag], "-", color="gray", linewidth=0.8)
    ax.plot(z.real, z.imag, "o")
    ax.annotate(f"{z}", (z.real, z.imag), textcoords="offset points", xytext=(5, 5))
ax.axhline(0, color="black", linewidth=0.6)
ax.axvline(0, color="black", linewidth=0.6)
ax.set(xlim=(-3, 4), ylim=(-3, 5), xlabel="real part", ylabel="imaginary part", title="Complex numbers as points")
ax.set_aspect("equal")
fig.tight_layout()
plt.show()
```

```output
z = (3+4j): |z| = 5.0000, arg z = +0.9273 rad = +53.1 deg
z = (-1+1j): |z| = 1.4142, arg z = +2.3562 rad = +135.0 deg
z = (-1-1j): |z| = 1.4142, arg z = -2.3562 rad = -135.0 deg
z = (2-2j): |z| = 2.8284, arg z = -0.7854 rad = -45.0 deg
z = (-1+0j): |z| = 1.0000, arg z = +3.1416 rad = +180.0 deg
```

The point 3 + 4i is 5 from the origin at about 53.1°. The lower-left point −1 − i is at −135°, not 45°: a plain arctangent of b/a = 1 would give 45° and put it in the wrong quadrant, which is why `atan2` uses the signs of both parts. The number −1 has argument exactly 180°, the top end of the range.

## 2. Polar form: r(cos θ + i sin θ)

If a point is at distance r and angle θ, then its real part is r cos θ and its imaginary part is r sin θ, from the definitions of sine and cosine on a circle. So every complex number can be written z = r(cos θ + i sin θ). This is the **polar form**. The form a + bi is called **rectangular** (or Cartesian) form. They describe the same number, and you convert with the formulas in the box.

One subtlety: the angle is not unique. Adding a full turn, 2π, to θ lands on the same point, so 3 + 4i also has angle 53.13° + 360°, or 53.13° − 360°. The argument in (−π, π] picks one representative, called the **principal value**. When you compare two angles, compare the points, or reduce both to the principal range first.

::: math
\[ z = r(\cos\theta + i\sin\theta), \qquad a = r\cos\theta, \quad b = r\sin\theta, \qquad r = |z|, \quad \theta = \arg z + 2\pi k \]
- $k$: any whole number. All these angles name the same point.
In code: convert with `cmath.polar` and `cmath.rect`, check the round trip, and show that adding 2π to the angle changes nothing.
:::

Predict before running: what rectangular number has modulus 2 and angle 150°?

```python type
z = 3 + 4j
r, theta = cmath.polar(z)
print(f"polar form of {z}: r = {r}, theta = {theta:.6f} rad")
print("back to rectangular:", cmath.rect(r, theta))
print("theta + 2 pi gives:", cmath.rect(r, theta + 2 * math.pi))
w = cmath.rect(2, math.radians(150))
print(f"r = 2 at 150 deg: {w.real:.6f} {w.imag:+.6f}i   (exact: -sqrt(3) + i = {-math.sqrt(3):.6f} + 1i)")
```

```output
polar form of (3+4j): r = 5.0, theta = 0.927295 rad
back to rectangular: (3.0000000000000004+3.9999999999999996j)
theta + 2 pi gives: (3.000000000000001+3.9999999999999996j)
r = 2 at 150 deg: -1.732051 +1.000000i   (exact: -sqrt(3) + i = -1.732051 + 1i)
```

`cmath.polar` returns the pair (r, θ) and `cmath.rect` turns it back. Adding a full turn gives the same point, up to a rounding difference in the last digit. The number with modulus 2 at 150° is −√3 + i, because cos 150° = −√3/2 and sin 150° = 1/2. Notice that `rect` takes radians; mixing up degrees and radians is the most common error with these functions.

::: challenge Polar form in degrees [easy]
Write `to_polar_deg(z)` returning a pair `(r, angle)` where `r` is the modulus of the complex number `z` and `angle` is its argument in degrees, in the range −180 < angle ≤ 180. Write `from_polar_deg(r, angle)` returning the complex number with that modulus and angle in degrees.
```python starter
def to_polar_deg(z):
    return abs(z), math.degrees(math.atan(z.imag / z.real))

def from_polar_deg(r, angle):
    return complex(r * math.cos(angle), r * math.sin(angle))
```
```python solution
def to_polar_deg(z):
    return abs(z), math.degrees(math.atan2(z.imag, z.real))

def from_polar_deg(r, angle):
    t = math.radians(angle)
    return complex(r * math.cos(t), r * math.sin(t))
```
```python test
_r, _a = to_polar_deg(3 + 4j)
assert math.isclose(_r, 5) and math.isclose(_a, 53.13010235415598), "3 + 4i: modulus 5 at about 53.13 degrees."
_r, _a = to_polar_deg(-1 - 1j)
assert math.isclose(_a, -135), "-1 - i is in the lower left, at -135 degrees. Use atan2(imag, real) so the quadrant is right."
_r, _a = to_polar_deg(-2 + 0j)
assert math.isclose(_a, 180), "-2 lies on the negative real axis, at 180 degrees."
_r, _a = to_polar_deg(5j)
assert math.isclose(_a, 90), "5i is straight up, at 90 degrees, even though its real part is 0."
assert abs(from_polar_deg(2, 150) - complex(-math.sqrt(3), 1)) < 1e-12, "Convert degrees to radians before cos and sin."
assert abs(from_polar_deg(3, -90) - (-3j)) < 1e-12, "Modulus 3 at -90 degrees is -3i."
"SUCCESS: You converted between rectangular and polar form with the quadrant handled correctly."
```
Hint: Use `math.atan2(z.imag, z.real)`, which handles every quadrant and a zero real part. In `from_polar_deg`, convert the angle with `math.radians` before taking cosine and sine.
:::

## 3. Multiply the lengths, add the angles

Take z₁ = r₁(cos α + i sin α) and z₂ = r₂(cos β + i sin β). Multiply them using the rule (ac − bd) + (ad + bc)i. The real part is r₁r₂(cos α cos β − sin α sin β), and the imaginary part is r₁r₂(cos α sin β + sin α cos β). Those two brackets are exactly the angle-sum identities from [trig identities](#/notebook-lab?lesson=math-trig-identities): cos(α + β) and sin(α + β). So the product is r₁r₂(cos(α + β) + i sin(α + β)).

In words: the modulus of a product is the product of the moduli, and the argument of a product is the sum of the arguments. Division does the opposite, dividing moduli and subtracting arguments. This is the precise version of "multiplication rotates and scales", and it is also a memory aid running the other way: if you forget the angle-sum formulas, multiply two unit complex numbers and read them off.

::: math
\[ z_1 z_2 = r_1 r_2\big(\cos(\alpha+\beta) + i\sin(\alpha+\beta)\big), \qquad \frac{z_1}{z_2} = \frac{r_1}{r_2}\big(\cos(\alpha-\beta) + i\sin(\alpha-\beta)\big) \]
- $|z_1 z_2| = |z_1|\,|z_2|$ and $\arg(z_1 z_2) = \arg z_1 + \arg z_2$, up to a multiple of 2π.
In code: multiply two numbers given in polar form, compare moduli and angles, and see the angle wrap when the sum passes 180°.
:::

Predict before running: multiply a number at 120° by one at 100°. The angles add to 220°. What will `cmath.phase` report, and why?

```python type
z1 = cmath.rect(2.0, math.radians(30))
z2 = cmath.rect(1.5, math.radians(45))
p = z1 * z2
print(f"|z1 z2| = {abs(p):.6f}  vs  |z1| |z2| = {abs(z1) * abs(z2):.6f}")
print(f"arg(z1 z2) = {math.degrees(cmath.phase(p)):.6f} deg  vs  30 + 45 = 75")
q = z1 / z2
print(f"|z1 / z2| = {abs(q):.6f}, arg = {math.degrees(cmath.phase(q)):.6f} deg")
big = cmath.rect(1, math.radians(120)) * cmath.rect(1, math.radians(100))
print(f"120 deg times 100 deg: phase = {math.degrees(cmath.phase(big)):.6f} deg")
```

```output
|z1 z2| = 3.000000  vs  |z1| |z2| = 3.000000
arg(z1 z2) = 75.000000 deg  vs  30 + 45 = 75
|z1 / z2| = 1.333333, arg = -15.000000 deg
120 deg times 100 deg: phase = -140.000000 deg
```

The product has modulus 3 = 2 × 1.5 and angle 75° = 30° + 45°. The quotient has modulus 4/3 and angle −15°. For 120° + 100° = 220°, the phase comes back as −140°, which is the same direction, 220° − 360°, reported in the principal range. The multiplication itself never had to worry about the wrap: it just multiplied four numbers and added.

## 4. Powers: repeat the rotation

Multiplying a number by itself n times multiplies its modulus by itself n times and adds its angle to itself n times. So zⁿ = rⁿ(cos nθ + i sin nθ). This is **De Moivre's theorem**, after Abraham de Moivre, who used it in the early 1700s. It turns a power, which would need n − 1 complex multiplications done naively, into one real power and one angle multiplication.

The picture explains a lot. If |z| = 1, the powers walk around the unit circle by equal steps of θ. If |z| < 1, each step also shrinks the length, so the powers spiral inward to 0; if |z| > 1 they spiral outward. This is the same behaviour you saw with exponential decay and growth, now combined with rotation. The damped spring of the previous lesson moves exactly like a spiral of this kind, sampled at equal time steps.

::: math
\[ z^n = r^n\big(\cos(n\theta) + i\sin(n\theta)\big) \]
- For $r<1$ the powers shrink toward 0; for $r=1$ they stay on the unit circle; for $r>1$ they grow.
In code: compute a power with De Moivre and with repeated multiplication, then plot the powers of three numbers with r below, at and above 1.
:::

Predict before running: (1 + i)⁸. The modulus of 1 + i is √2 and its angle is 45°. What is the answer?

```python type
z = 1 + 1j
r, t = cmath.polar(z)
print("(1+i)^8 by De Moivre:", cmath.rect(r ** 8, 8 * t))
print("(1+i)^8 by Python:   ", z ** 8)
fig, ax = plt.subplots(figsize=(5.5, 5.5))
for radius, label in [(0.9, "r = 0.9"), (1.0, "r = 1"), (1.06, "r = 1.06")]:
    w = cmath.rect(radius, math.radians(25))
    powers = np.array([w ** n for n in range(30)])
    ax.plot(powers.real, powers.imag, "-o", markersize=3, label=label)
ax.set(xlabel="real part", ylabel="imaginary part", title="Powers of a complex number at 25 degrees")
ax.set_aspect("equal")
ax.legend()
fig.tight_layout()
plt.show()
```

```output
(1+i)^8 by De Moivre: (16.000000000000007-3.918869757271532e-15j)
(1+i)^8 by Python:    (16+0j)
```

(1 + i)⁸ = 16: the modulus is (√2)⁸ = 16, and the angle is 8 × 45° = 360°, a full turn back to the positive real axis. De Moivre gives 16 with a tiny rounding error in the imaginary part; Python's `**` gives exactly 16. In the plot, the three sequences take equal 25° steps; the one with r = 0.9 spirals in, r = 1 circles, and r = 1.06 spirals out.

::: challenge Repeated turn and scale [medium]
A drawing robot starts at the origin, facing along the positive x axis, with step length 1. At each step it moves forward by its current step length, then turns left by `turn_deg` degrees and multiplies its step length by `scale`. Write `path(n, turn_deg, scale)` returning the list of n + 1 positions it visits (as complex numbers), starting with 0. Use complex multiplication for the turn-and-scale.
```python starter
def path(n, turn_deg, scale):
    pos = 0
    step = 1
    out = [pos]
    for _ in range(n):
        pos = pos + step
        step = step * scale
        out.append(pos)
    return out
```
```python solution
def path(n, turn_deg, scale):
    turn = cmath.rect(scale, math.radians(turn_deg))
    pos = 0j
    step = 1 + 0j
    out = [pos]
    for _ in range(n):
        pos = pos + step
        step = step * turn
        out.append(pos)
    return out
```
```python test
_p = path(4, 90, 1)
assert len(_p) == 5 and abs(_p[0]) == 0, "Return n + 1 positions, starting at 0."
assert all(abs(a - b) < 1e-12 for a, b in zip(_p, [0, 1, 1 + 1j, 1j, 0])), "Four steps of 1 with 90-degree left turns trace a unit square. Turn the step by multiplying it by a unit complex number."
_p = path(3, 0, 0.5)
assert all(abs(a - b) < 1e-12 for a, b in zip(_p, [0, 1, 1.5, 1.75])), "No turn, halving steps: 1, 1.5, 1.75."
_p = path(2, 180, 2)
assert all(abs(a - b) < 1e-12 for a, b in zip(_p, [0, 1, -1])), "Turn round and double: forward 1, then back 2."
_p = path(6, 60, 1)
assert abs(_p[-1]) < 1e-12, "Six 60-degree turns with equal steps close a hexagon."
"SUCCESS: You drew a turning, scaling path with one complex multiplication per step."
```
Hint: Build one complex number `turn = cmath.rect(scale, math.radians(turn_deg))` that both rotates and scales. Each step, add `step` to the position, then set `step = step * turn`.
:::

## 5. Averaging angles without the wrap-around bug

Back to the wind vanes at 350° and 10°. The arithmetic mean, 180°, is wrong because the numbers 350 and 10 are far apart while the directions are close. Here is the fix. Turn each angle into a unit complex number, cos θ + i sin θ, which is a point on the unit circle. Average those points as ordinary complex numbers. Then take the argument of the average. Points near the top of the circle average to a point near the top, whatever their angle labels say.

The length of the average carries information too. If all the directions agree, the average lies on the circle and its length is 1. If they are spread evenly around the circle, they cancel and the length is near 0, so the "average direction" is meaningless; good code reports that rather than returning a random angle. This length is called the **mean resultant length**, and statisticians use it as a measure of how concentrated a set of directions is. It is how weather stations, compasses and animal-navigation studies summarise directions.

::: math
\[ \bar z = \frac{1}{n}\sum_{k=1}^{n} \big(\cos\theta_k + i\sin\theta_k\big), \qquad \bar\theta = \arg \bar z, \qquad R = |\bar z| \in [0, 1] \]
- $\bar\theta$: the circular mean direction; $R$: the mean resultant length, 1 when all angles agree and near 0 when they cancel.
In code: average three sets of wind directions both ways, and print the resultant length for each.
:::

Predict before running: for the three directions 0°, 120° and 240°, what will the resultant length be?

```python type
def circular_mean(degrees_list):
    zs = [cmath.rect(1, math.radians(d)) for d in degrees_list]
    zbar = sum(zs) / len(zs)
    return round(math.degrees(cmath.phase(zbar)), 9) % 360, abs(zbar)

for readings in [[350, 10], [350, 10, 20, 5], [0, 120, 240]]:
    mean_dir, R = circular_mean(readings)
    print(f"{readings}: naive mean {sum(readings) / len(readings):6.1f} deg, circular mean {mean_dir:6.1f} deg, R = {R:.3f}")
```

```output
[350, 10]: naive mean  180.0 deg, circular mean    0.0 deg, R = 0.985
[350, 10, 20, 5]: naive mean   96.2 deg, circular mean    6.3 deg, R = 0.982
[0, 120, 240]: naive mean  120.0 deg, circular mean  135.0 deg, R = 0.000
```

For 350° and 10°, the circular mean is 0° (north), while the naive mean says 180°. For four readings clustered near north it is about 6.3°, with R = 0.98, a tight cluster. For three directions evenly spread, R is essentially zero: the unit vectors cancel and there is no meaningful average, so the printed angle is just rounding noise. The `% 360` maps the result from (−180, 180] into [0, 360), the usual compass range. The rounding to 9 decimals before it matters: the sines of 350° and 10° cancel only up to rounding, so the raw angle is a hair below zero, and without rounding `% 360` would turn it into 359.99999999…, which prints as 360.0.

::: challenge Mean heading [hard]
Write `mean_heading(degrees_list, min_r=1e-9)` returning the circular mean of compass headings in degrees, in the range 0 ≤ heading < 360, rounded to 6 decimal places. Raise `ValueError` if the list is empty or if the mean resultant length is below `min_r`, since then there is no meaningful mean.
```python starter
def mean_heading(degrees_list, min_r=1e-9):
    return round(sum(degrees_list) / len(degrees_list) % 360, 6)
```
```python solution
def mean_heading(degrees_list, min_r=1e-9):
    if not degrees_list:
        raise ValueError("no headings")
    zbar = sum(cmath.rect(1, math.radians(d)) for d in degrees_list) / len(degrees_list)
    if abs(zbar) < min_r:
        raise ValueError("the headings cancel out")
    return round(math.degrees(cmath.phase(zbar)) % 360, 6) % 360
```
```python test
assert mean_heading([350, 10]) == 0, "350 and 10 average to north, 0 degrees, not 180."
assert mean_heading([90, 180]) == 135, "90 and 180 average to 135."
assert math.isclose(mean_heading([350, 10, 20, 5]), 6.271074, abs_tol=1e-6), "Average unit vectors, then take the angle."
assert mean_heading([270, 300]) == 285, "Return angles in the range 0 to 360, not -75."
assert mean_heading([359.9999999]) < 360, "The result must stay below 360."
for _bad in ([], [0, 180], [0, 120, 240]):
    try:
        mean_heading(_bad)
    except ValueError:
        pass
    else:
        assert False, "An empty list, or headings that cancel out, must raise ValueError."
"SUCCESS: You averaged directions on the circle and refused to average directions that cancel."
```
Hint: Turn each heading into `cmath.rect(1, math.radians(d))`, average them, check the length against `min_r`, then convert the phase to degrees and reduce with `% 360`. Rounding can turn 359.9999999 into 360.0, so apply `% 360` once more after rounding.
:::

## Reference: polar form

- The complex plane: a + bi is the point (a, b); real axis across, imaginary axis up.
- Modulus |z| = √(a² + b²); argument arg z = atan2(b, a), principal value in (−π, π].
- Polar form z = r(cos θ + i sin θ); `cmath.polar(z)` → (r, θ), `cmath.rect(r, θ)` → z, radians.
- Products multiply moduli and add arguments; quotients divide and subtract.
- De Moivre: zⁿ = rⁿ(cos nθ + i sin nθ); powers spiral in, circle or spiral out as r < 1, = 1, > 1.
- Average directions as unit complex numbers; the mean's length R says whether the average means anything.

As a transfer task, change `path` to turn 144° with scale 1 and five steps, and predict the shape before plotting it. The next lesson explains why cos θ + i sin θ deserves a shorter name, e^{iθ}, and what exponentials have to do with rotation.
