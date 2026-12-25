# Roots of complex numbers

How many numbers cube to 8? Over the real numbers, one: 2. A designer laying out six bolt holes evenly around a flange, an engineer balancing the three phases of a power supply, and the fast Fourier transform inside every audio app all use the full answer, which is three. The other two cube roots of 8 are complex, and the three together sit evenly around a circle. That even spacing is not a coincidence, and it is the useful part.

This lesson uses Euler's formula from [the previous lesson](#/notebook-lab?lesson=math-eulers-formula) to find every n-th root of any complex number. You will see why there are always exactly n of them, why they form a regular polygon, why they add up to zero, and why that last fact is what lets three-phase power share one return wire.

Prerequisites: [Euler's formula](#/notebook-lab?lesson=math-eulers-formula) and [the complex plane and polar form](#/notebook-lab?lesson=math-the-complex-plane). Run the demos in order: the first one imports the libraries the rest use.

## 1. The n-th roots of 1

Which complex numbers z satisfy zⁿ = 1? Write z in polar form, z = r e^{iθ}. Then zⁿ = rⁿ e^{inθ}, by De Moivre. For that to equal 1 = 1·e^{i·0}, the moduli must match, so rⁿ = 1 and r = 1. The angles must match up to whole turns, because e^{iθ} repeats every 2π: nθ = 2πk for some whole number k. So θ = 2πk/n.

The values k = 0, 1, …, n − 1 give n different angles, evenly spaced by 2π/n, a full turn divided into n equal parts. Taking k = n gives angle 2π, the same point as k = 0, and from there the values repeat. So there are exactly n solutions, called the **n-th roots of unity** ("unity" is an old word for 1). They are the corners of a regular n-sided polygon inscribed in the unit circle, with one corner at 1.

::: math
\[ z^n = 1 \;\Longleftrightarrow\; z = e^{2\pi i k/n}, \quad k = 0, 1, \dots, n-1 \]
- $n$: a positive whole number; $k$: which root. Angles are spaced 2π/n apart.
- The root with k = 1, $\omega = e^{2\pi i/n}$, generates the rest: the k-th root is $\omega^k$.
In code: compute the 6th roots of unity, check that each one's 6th power is 1, and draw the roots for n = 3, 5 and 8.
:::

Predict before running: the 4th roots of unity. You know two real numbers whose 4th power is 1. What are the other two?

```python type
import math
import cmath
import numpy as np
import matplotlib.pyplot as plt

n = 6
roots = [cmath.exp(2j * math.pi * k / n) for k in range(n)]
for k, z in enumerate(roots):
    print(f"k = {k}: z = {z.real:+.4f} {z.imag:+.4f}i, angle {math.degrees(cmath.phase(z)):+7.1f} deg, z^6 = {z ** 6:.6f}")
fig, axes = plt.subplots(1, 3, figsize=(10, 3.6))
circle = np.exp(1j * np.linspace(0, 2 * np.pi, 200))
for ax, m in zip(axes, [3, 5, 8]):
    pts = np.exp(2j * np.pi * np.arange(m + 1) / m)
    ax.plot(circle.real, circle.imag, color="gray", linewidth=0.7)
    ax.plot(pts.real, pts.imag, "-o")
    ax.set(title=f"{m}th roots of unity", xlim=(-1.3, 1.3), ylim=(-1.3, 1.3))
    ax.set_aspect("equal")
fig.tight_layout()
plt.show()
```

```output
k = 0: z = +1.0000 +0.0000i, angle    +0.0 deg, z^6 = 1.000000+0.000000j
k = 1: z = +0.5000 +0.8660i, angle   +60.0 deg, z^6 = 1.000000-0.000000j
k = 2: z = -0.5000 +0.8660i, angle  +120.0 deg, z^6 = 1.000000-0.000000j
k = 3: z = -1.0000 +0.0000i, angle  +180.0 deg, z^6 = 1.000000-0.000000j
k = 4: z = -0.5000 -0.8660i, angle  -120.0 deg, z^6 = 1.000000-0.000000j
k = 5: z = +0.5000 -0.8660i, angle   -60.0 deg, z^6 = 1.000000+0.000000j
```

The six roots sit at 0°, 60°, 120°, 180°, −120° and −60°, and each one's 6th power is 1 up to rounding. Two of them are the real roots 1 and −1; the rest are complex. In the plots, joining the n-th roots in order draws a regular triangle, pentagon and octagon. For the 4th roots in the prediction, the answer is 1, i, −1 and −i, the four compass points.

## 2. The n-th roots of any number

Now solve zⁿ = w for any nonzero w. Write w = R e^{iφ}. The same argument gives rⁿ = R, so r = R^{1/n}, the ordinary positive real n-th root of the modulus. And nθ = φ + 2πk, so θ = (φ + 2πk)/n. Again k = 0, …, n − 1 gives n different roots, all on a circle of radius R^{1/n}, spaced 2π/n apart. The k = 0 root, with angle φ/n, is called the **principal root**. It is the one Python returns for `w ** (1/n)`.

There is a neat shortcut. Once you have one root z₀, multiplying it by each n-th root of unity gives all of them, because (z₀ ωᵏ)ⁿ = z₀ⁿ (ωⁿ)ᵏ = w · 1. So the roots of any number are the roots of unity, scaled and turned. This is the precise sense in which the n-th roots of every number look alike: a regular polygon, centred at 0, of a size and tilt set by w.

::: math
\[ z^n = w = R\,e^{i\varphi} \;\Longleftrightarrow\; z = R^{1/n}\, e^{i(\varphi + 2\pi k)/n}, \quad k = 0, 1, \dots, n-1 \]
- $R^{1/n}$: the positive real n-th root of the modulus; φ: the argument of w.
- Each root equals the principal root times an n-th root of unity.
In code: find all three cube roots of 8 and of 8i, compare with Python's single answer, and check each by cubing it.
:::

Predict before running: the cube roots of 8 have modulus 2. The principal one is 2. At what angles are the other two?

```python type
def nth_roots(w, n):
    R, phi = cmath.polar(w)
    return [cmath.rect(R ** (1 / n), (phi + 2 * math.pi * k) / n) for k in range(n)]

for w in [8, 8j, -27]:
    rs = nth_roots(w, 3)
    print(f"cube roots of {w}:")
    for z in rs:
        print(f"   {z.real:+.4f} {z.imag:+.4f}i  (angle {math.degrees(cmath.phase(z)):+7.2f} deg), cubed = {z ** 3:.4f}")
    print(f"   Python's ({w}) ** (1/3) = {complex(w) ** (1 / 3):.4f}")
```

```output
cube roots of 8:
   +2.0000 +0.0000i  (angle   +0.00 deg), cubed = 8.0000+0.0000j
   -1.0000 +1.7321i  (angle +120.00 deg), cubed = 8.0000-0.0000j
   -1.0000 -1.7321i  (angle -120.00 deg), cubed = 8.0000-0.0000j
   Python's (8) ** (1/3) = 2.0000+0.0000j
cube roots of 8j:
   +1.7321 +1.0000i  (angle  +30.00 deg), cubed = 0.0000+8.0000j
   -1.7321 +1.0000i  (angle +150.00 deg), cubed = -0.0000+8.0000j
   -0.0000 -2.0000i  (angle  -90.00 deg), cubed = 0.0000+8.0000j
   Python's (8j) ** (1/3) = 1.7321+1.0000j
cube roots of -27:
   +1.5000 +2.5981i  (angle  +60.00 deg), cubed = -27.0000+0.0000j
   -3.0000 +0.0000i  (angle +180.00 deg), cubed = -27.0000+0.0000j
   +1.5000 -2.5981i  (angle  -60.00 deg), cubed = -27.0000-0.0000j
   Python's (-27) ** (1/3) = 1.5000+2.5981j
```

The cube roots of 8 are 2 and −1 ± √3 i ≈ −1 ± 1.7321i, at 0° and ±120°. For 8i the principal root is at 30°, a third of 90°, and the other two are 120° further on each side. For −27, Python's `(-27) ** (1/3)` returns 1.5 + 2.598i, the root at 60°, not the real root −3. That surprises many people: Python, like most languages, returns the principal complex root for a negative base, and the real cube root is the k = 1 root. If you want the real cube root of a negative number, `np.cbrt(-27)` gives −3.

::: challenge All n-th roots [easy]
Write `roots(w, n)` returning a list of all n complex n-th roots of the nonzero complex number `w`, in order k = 0, 1, …, n − 1 as in section 2 (k = 0 is the principal root). Raise `ValueError` if `n` is not a positive whole number or if `w` is 0.
```python starter
def roots(w, n):
    return [w ** (1 / n)]
```
```python solution
def roots(w, n):
    if not isinstance(n, int) or n < 1:
        raise ValueError("n must be a positive whole number")
    if w == 0:
        raise ValueError("0 has only the root 0")
    R, phi = cmath.polar(w)
    return [cmath.rect(R ** (1 / n), (phi + 2 * math.pi * k) / n) for k in range(n)]
```
```python test
_r = roots(8, 3)
assert len(_r) == 3, "There are n roots, not one."
assert all(abs(z ** 3 - 8) < 1e-12 for z in _r), "Every root, cubed, must give 8."
assert abs(_r[0] - 2) < 1e-12 and abs(_r[1] - complex(-1, math.sqrt(3))) < 1e-12, "Order by k: the principal root 2 first, then the one at 120 degrees."
_r = roots(1, 4)
assert all(abs(a - b) < 1e-12 for a, b in zip(_r, [1, 1j, -1, -1j])), "The 4th roots of unity are 1, i, -1, -i."
_r = roots(-16, 4)
assert all(abs(z ** 4 + 16) < 1e-12 for z in _r) and abs(_r[0] - complex(math.sqrt(2), math.sqrt(2))) < 1e-12, "-16 has modulus 16 and angle pi: the principal 4th root is 2 at 45 degrees."
for _args in [(0, 3), (8, 0), (8, 2.5)]:
    try:
        roots(*_args)
    except ValueError:
        pass
    else:
        assert False, "Reject w = 0 and any n that is not a positive whole number."
"SUCCESS: You found every n-th root of a complex number, spaced evenly around a circle."
```
Hint: Use `cmath.polar(w)` to get R and φ. The k-th root is `cmath.rect(R ** (1/n), (phi + 2*math.pi*k) / n)`. Validate the inputs before computing.
:::

## 3. Why exactly n: polynomials and their roots

The equation zⁿ − w = 0 is a polynomial equation of degree n, and it has exactly n roots. That is a special case of a much bigger fact, the **fundamental theorem of algebra**: every polynomial of degree n with complex coefficients has exactly n complex roots, counted with repetition. Over the real numbers, x² + 1 has no roots at all; over the complex numbers no polynomial is ever missing any. That completeness is one of the main reasons complex numbers are used throughout engineering.

NumPy's `np.roots` finds all the roots of a polynomial from its list of coefficients, highest power first. It does it by building a matrix whose eigenvalues are the roots, a technique you will meet in the eigenvalue lessons. For zⁿ − w the coefficients are 1, then n − 1 zeros, then −w. For a polynomial with real coefficients, any complex roots come in conjugate pairs, as you saw for quadratics.

::: math
\[ a_n z^n + a_{n-1} z^{n-1} + \dots + a_1 z + a_0 = a_n (z - z_1)(z - z_2)\cdots(z - z_n) \]
- $z_1, \dots, z_n$: the n roots, which may repeat. Real coefficients mean complex roots come in conjugate pairs.
In code: find the roots of z⁵ − 32 with `np.roots` and with the polar formula, then the roots of a cubic with real coefficients.
:::

Predict before running: z³ − 2z² + z − 2 = 0. Try z = 2. If that is a root, what quadratic is left, and what are its roots?

```python type
print("np.roots for z^5 - 32:")
for z in sorted(np.roots([1, 0, 0, 0, 0, -32]), key=lambda z: cmath.phase(z) % (2 * math.pi)):
    print(f"   {z:.4f}")
print("polar formula:", [f"{z:.4f}" for z in nth_roots(32, 5)])
cubic = [1, -2, 1, -2]
r = np.roots(cubic)
print("roots of z^3 - 2z^2 + z - 2:", np.round(r, 6))
print("multiplying (z - root) back out gives coefficients:", np.round(np.poly(r).real, 6))
```

```output
np.roots for z^5 - 32:
   2.0000+0.0000j
   0.6180+1.9021j
   -1.6180+1.1756j
   -1.6180-1.1756j
   0.6180-1.9021j
polar formula: ['2.0000+0.0000j', '0.6180+1.9021j', '-1.6180+1.1756j', '-1.6180-1.1756j', '0.6180-1.9021j']
roots of z^3 - 2z^2 + z - 2: [2.+0.j 0.+1.j 0.-1.j]
multiplying (z - root) back out gives coefficients: [ 1. -2.  1. -2.]
```

All five fifth roots of 32 have modulus 2, at 72° spacing, and both methods find the same five (sorted by angle). The cubic has the real root 2 and the conjugate pair ±i: dividing out (z − 2) leaves z² + 1. `np.poly` multiplies the factors (z − root) back together and recovers the original coefficients, a good habit for checking any root-finder's output.

## 4. The roots of unity add up to zero

Add all n of the n-th roots of unity, for any n ≥ 2. The answer is 0. One way to see it: the sum S does not change if you rotate every root by one step, multiplying each by ω = e^{2πi/n}, because that just shuffles them. So ωS = S, which means (ω − 1)S = 0. Since ω ≠ 1 when n ≥ 2, S must be 0. Physically, n equal forces pulling in evenly spaced directions cancel exactly.

This is how three-phase electricity works. A power station generates three voltages of equal size, each a third of a cycle (120°) behind the previous one. As phasors, the subject of the next lesson, they are V, Vω and Vω² with ω = e^{2πi/3}, the cube roots of unity scaled by V. If the three loads draw equal currents, the currents are also spaced 120° apart and add to zero, so the shared return wire, the **neutral**, carries no current at all. An unbalanced load leaves a nonzero sum, and that sum is the neutral current.

::: math
\[ \sum_{k=0}^{n-1} e^{2\pi i k/n} = 0 \quad (n \ge 2), \qquad I_N = I_a + I_b\,\omega + I_c\,\omega^2, \quad \omega = e^{2\pi i/3} \]
- $I_a, I_b, I_c$: the current sizes on the three phases (A), each lagging the previous by 120°.
- $I_N$: the neutral current as a complex number; its modulus is the size of the current in the neutral wire.
In code: add the n-th roots of unity for several n, then compute the neutral current for a balanced and an unbalanced load.
:::

Predict before running: phases carrying 10 A, 10 A and 7 A. Will the neutral carry 0 A, 3 A, or something else?

```python type
for n in [2, 3, 5, 12]:
    s = sum(cmath.exp(2j * math.pi * k / n) for k in range(n))
    print(f"sum of the {n:2d} roots of unity: {s.real:+.2e} {s.imag:+.2e}i")
w = cmath.exp(2j * math.pi / 3)
for Ia, Ib, Ic in [(10, 10, 10), (10, 10, 7), (10, 0, 0)]:
    IN = Ia + Ib * w + Ic * w ** 2
    print(f"phases {Ia:2d} A, {Ib:2d} A, {Ic:2d} A: neutral current {abs(IN):.3f} A")
```

```output
sum of the  2 roots of unity: +0.00e+00 +1.22e-16i
sum of the  3 roots of unity: -2.22e-16 +2.22e-16i
sum of the  5 roots of unity: -1.11e-16 +1.11e-16i
sum of the 12 roots of unity: -5.55e-16 +2.22e-16i
phases 10 A, 10 A, 10 A: neutral current 0.000 A
phases 10 A, 10 A,  7 A: neutral current 3.000 A
phases 10 A,  0 A,  0 A: neutral current 10.000 A
```

Every sum is zero up to rounding errors around 10⁻¹⁵. With balanced 10 A loads the neutral carries nothing. With 10, 10 and 7 A it carries 3 A: the two equal 10 A currents and 7 A of the third cancel, leaving the unmatched 3 A. With only one phase loaded, the neutral carries the whole 10 A back. Electricians balance loads across phases so that the neutral stays lightly loaded.

::: challenge Neutral current [medium]
Write `neutral(Ia, Ib, Ic)` returning the size, in amperes, of the neutral current for three-phase loads drawing currents of sizes `Ia`, `Ib`, `Ic` on three phases whose currents are spaced 120° apart (multiply them by 1, ω and ω² as in section 4). Round to 6 decimal places. Then write `balanced(Ia, Ib, Ic, tol=0.01)` returning `True` if the neutral current is at most `tol` times the largest phase current.
```python starter
def neutral(Ia, Ib, Ic):
    return round(abs(Ia + Ib + Ic), 6)

def balanced(Ia, Ib, Ic, tol=0.01):
    return neutral(Ia, Ib, Ic) == 0
```
```python solution
def neutral(Ia, Ib, Ic):
    w = cmath.exp(2j * math.pi / 3)
    return round(abs(Ia + Ib * w + Ic * w ** 2), 6)

def balanced(Ia, Ib, Ic, tol=0.01):
    largest = max(Ia, Ib, Ic)
    return neutral(Ia, Ib, Ic) <= tol * largest
```
```python test
assert neutral(10, 10, 10) == 0, "Equal currents 120 degrees apart add to zero."
assert neutral(10, 10, 7) == 3, "10, 10 and 7 A leave 3 A in the neutral. Each phase is rotated by a cube root of unity before adding."
assert neutral(10, 0, 0) == 10, "One loaded phase sends its whole current back on the neutral."
assert neutral(5, 5, 0) == 5, "Two equal phases 120 degrees apart add to a current of the same size."
assert balanced(100, 100, 99.5), "A 0.5 A neutral on 100 A phases is within 1%."
assert not balanced(100, 100, 90), "A 10 A neutral on 100 A phases is not balanced."
assert balanced(0, 0, 0), "No load at all is balanced."
"SUCCESS: You used the cube roots of unity to find the current in a three-phase neutral wire."
```
Hint: Let `w = cmath.exp(2j * math.pi / 3)`. The neutral current is `abs(Ia + Ib*w + Ic*w**2)`. For `balanced`, compare it with `tol * max(Ia, Ib, Ic)` using `<=`, so that all-zero loads pass.
:::

## 5. Evenly spaced points on a circle

The roots of unity are also simply the cleanest way to place n points evenly around a circle. Bolt holes on a flange, spokes on a wheel, the sample points of a polar plot, the corners of a regular polygon in a CAD sketch: each is centre + radius × e^{i(θ₀ + 2πk/n)}, where θ₀ sets where the first point goes. There is no accumulating error from adding angles step by step, because each point is computed directly from k.

Powers of the single root ω = e^{2πi/n} matter in signal processing, where they are called **twiddle factors**. In [seeing frequencies](#/notebook-lab?lesson=math-seeing-frequencies), the discrete Fourier transform compared a signal with waves at each frequency. Those waves, sampled at n points, are exactly the powers ω^{jk}. The fast Fourier transform is fast because powers of ω repeat in patterns: ω^{n/2} = −1, so half the work can be reused. You will build that in a later lesson; for now the key idea is that the roots of unity are the sampled waves.

::: math
\[ P_k = C + r\,e^{i(\theta_0 + 2\pi k/n)}, \quad k = 0, \dots, n-1, \qquad \omega^{n/2} = -1 \text{ for even } n \]
- $C$: the centre as a complex number; $r$: the radius; $\theta_0$: the angle of the first point.
In code: lay out six bolt holes on a 50 mm pitch circle centred at (100, 80), starting at 90°, and check the spacing between neighbours.
:::

Predict before running: on a circle of diameter 50 mm with six holes, how far apart are neighbouring holes, centre to centre?

```python type
C = 100 + 80j
r = 25.0
n = 6
theta0 = math.radians(90)
holes = [C + r * cmath.exp(1j * (theta0 + 2 * math.pi * k / n)) for k in range(n)]
for k, h in enumerate(holes):
    print(f"hole {k}: ({h.real:8.3f}, {h.imag:8.3f}) mm")
gaps = [abs(holes[(k + 1) % n] - holes[k]) for k in range(n)]
print("neighbour spacings:", [round(g, 6) for g in gaps])
w = cmath.exp(2j * math.pi / 8)
print("for n = 8, omega^4 =", np.round(w ** 4, 12))
```

```output
hole 0: ( 100.000,  105.000) mm
hole 1: (  78.349,   92.500) mm
hole 2: (  78.349,   67.500) mm
hole 3: ( 100.000,   55.000) mm
hole 4: ( 121.651,   67.500) mm
hole 5: ( 121.651,   92.500) mm
neighbour spacings: [25.0, 25.0, 25.0, 25.0, 25.0, 25.0]
for n = 8, omega^4 = (-1+0j)
```

The first hole sits straight above the centre at (100, 105), and the others follow anticlockwise. Every neighbour spacing is exactly 25 mm, the radius, because a regular hexagon is made of six equilateral triangles. The last line confirms ω⁴ = −1 for n = 8: half a turn of eighths is a half turn, which is the repetition the fast Fourier transform exploits.

::: challenge Bolt circle layout [hard]
Write `bolt_circle(cx, cy, diameter, n, start_deg=0.0)` returning a list of n `(x, y)` tuples of floats rounded to 4 decimal places: the hole centres evenly spaced anticlockwise on a circle of the given diameter centred at (cx, cy), with the first hole at angle `start_deg`. Also write `chord(diameter, n)` returning the centre-to-centre distance between neighbouring holes as a float, using the modulus of the difference of two neighbouring roots of unity (not a trig formula you look up). Raise `ValueError` if n < 2 or the diameter is not positive.
```python starter
def bolt_circle(cx, cy, diameter, n, start_deg=0.0):
    pts = []
    for k in range(n):
        t = math.radians(start_deg + 360 / n)
        pts.append((round(cx + diameter * math.cos(t), 4), round(cy + diameter * math.sin(t), 4)))
    return pts

def chord(diameter, n):
    return diameter / n
```
```python solution
def bolt_circle(cx, cy, diameter, n, start_deg=0.0):
    if n < 2 or diameter <= 0:
        raise ValueError("need n >= 2 and a positive diameter")
    c = complex(cx, cy)
    r = diameter / 2
    t0 = math.radians(start_deg)
    pts = []
    for k in range(n):
        p = c + r * cmath.exp(1j * (t0 + 2 * math.pi * k / n))
        pts.append((round(p.real, 4), round(p.imag, 4)))
    return pts

def chord(diameter, n):
    if n < 2 or diameter <= 0:
        raise ValueError("need n >= 2 and a positive diameter")
    return float(diameter / 2 * abs(cmath.exp(2j * math.pi / n) - 1))
```
```python test
_p = bolt_circle(0, 0, 2, 4)
assert len(_p) == 4, "Return n holes."
assert [(round(x, 4) + 0.0, round(y, 4) + 0.0) for x, y in _p] == [(1, 0), (0, 1), (-1, 0), (0, -1)], "Diameter 2 means radius 1; holes at 0, 90, 180, 270 degrees. Use k in the angle."
_p = bolt_circle(100, 80, 50, 6, 90)
assert _p[0] == (100.0, 105.0) and math.isclose(_p[1][0], 78.3494) and math.isclose(_p[1][1], 92.5), "The section 5 flange: first hole at (100, 105), next at 150 degrees."
assert math.isclose(chord(50, 6), 25), "Six holes on a 50 mm circle are 25 mm apart."
assert math.isclose(chord(10, 2), 10), "Two holes are a diameter apart."
assert math.isclose(chord(100, 4), 50 * math.sqrt(2)), "Four holes on a 100 mm circle: 50 * sqrt(2) apart."
for _args in [(0, 0, 10, 1), (0, 0, 0, 4), (0, 0, -5, 4)]:
    try:
        bolt_circle(*_args)
    except ValueError:
        pass
    else:
        assert False, "Reject n < 2 and non-positive diameters."
"SUCCESS: You laid out a bolt circle from the roots of unity and measured its hole spacing."
```
Hint: The radius is half the diameter, and hole k is at angle `start + 2*pi*k/n`. For the chord, two neighbouring holes differ by r(e^{2πi/n} − 1), so the spacing is `r * abs(cmath.exp(2j*math.pi/n) - 1)`.
:::

## Reference: roots of complex numbers

- zⁿ = 1 has n solutions e^{2πik/n}, k = 0, …, n − 1: a regular polygon on the unit circle.
- zⁿ = R e^{iφ} has n solutions R^{1/n} e^{i(φ + 2πk)/n}; k = 0 is the principal root, which Python's `** (1/n)` returns.
- Every root is the principal root times a root of unity.
- A degree-n polynomial has exactly n complex roots (fundamental theorem of algebra); `np.roots` finds them, `np.poly` rebuilds the coefficients.
- The n-th roots of unity add to 0 (n ≥ 2): balanced three-phase currents need no neutral current.
- Evenly spaced points: C + r e^{i(θ₀ + 2πk/n)}; powers of e^{2πi/n} are the sampled waves of the Fourier transform.

As a transfer task, find the 5th roots of −1 and predict, before running, which one is real. The next lesson uses complex numbers to analyse AC circuits, where each voltage and current is a rotating arrow called a phasor.
