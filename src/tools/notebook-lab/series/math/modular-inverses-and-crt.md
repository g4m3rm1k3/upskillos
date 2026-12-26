# Modular inverses and the Chinese remainder theorem

Modular arithmetic adds, subtracts and multiplies without trouble, but division is another matter. Modulo 12, the equation 4x ≡ 1 has no solution at all, while modulo 13 every nonzero number has a reciprocal. The difference is the gcd: a has an **inverse** modulo m exactly when gcd(a, m) = 1, and the extended Euclidean algorithm finds it. When m is a prime p, every nonzero remainder is invertible, so the remainders form a **field**, a number system where all four operations work, and polynomials, linear algebra and interpolation all carry over. The **Chinese remainder theorem** completes the picture: knowing a number's remainders modulo several coprime moduli determines it modulo their product, so a big calculation can be split into many small independent ones and reassembled.

This lesson finds inverses and solves linear congruences, counts the invertible remainders with Euler's φ, and proves Wilson's theorem by pairing inverses; splits a secret into shares with polynomials modulo a prime; solves systems of congruences with the Chinese remainder theorem; computes exact determinants of integer matrices from their remainders; and builds and breaks the Hill cipher with matrix inverses modulo 26.

Prerequisites: [modular arithmetic](#/notebook-lab?lesson=math-modular-arithmetic), [divisibility, primes and the Euclidean algorithm](#/notebook-lab?lesson=math-divisibility-and-gcd), [Gaussian elimination](#/notebook-lab?lesson=math-gaussian-elimination) and [interpolation](#/notebook-lab?lesson=math-interpolation). Run the demos in order: the first one imports the libraries the rest use.

## 1. When can you divide?

An **inverse** of a modulo m is a number x with ax ≡ 1 (mod m). By Bézout's identity, if gcd(a, m) = 1 then ax + my = 1 for some integers x and y, and reducing mod m gives ax ≡ 1, so the extended Euclidean algorithm hands over the inverse directly. If gcd(a, m) = g > 1, then ax − 1 would have to be a multiple of m and hence of g, which is impossible, since g divides ax but not 1. Such an a is a **zero divisor**: multiplying it by m/g gives 0, as 4 · 3 ≡ 0 (mod 12). A linear congruence ax ≡ b (mod m) has solutions exactly when g divides b, and then it has g of them modulo m. The number of invertible remainders is **Euler's totient** φ(m), with φ(m) = m ∏(1 − 1/p) over the primes p dividing m. Pairing each remainder with its inverse also proves **Wilson's theorem**: for a prime p, (p − 1)! ≡ −1 (mod p). Every factor cancels with its inverse except 1 and p − 1, the two remainders that are their own inverses.

::: math
\[ a^{-1} \bmod m \text{ exists} \iff \gcd(a, m) = 1, \qquad ax \equiv b \ (\mathrm{mod}\ m) \text{ solvable} \iff \gcd(a, m) \mid b, \qquad \varphi(m) = m \prod_{p \mid m} \left(1 - \tfrac{1}{p}\right) \]
In code: list the invertible remainders and zero divisors modulo 12 and every inverse modulo 13; solve 6x ≡ 4 and 6x ≡ 5 (mod 10) by formula and by brute force; check φ(m) by counting; and test Wilson's theorem for n up to 30.
:::

Predict before running: modulo 12, which remainders have inverses, and what is the inverse of each?

```python type
import itertools
import math
import random
import numpy as np
import pandas as pd
from fractions import Fraction

def extended_gcd(a, b):
    old_r, r, old_x, x, old_y, y = a, b, 1, 0, 0, 1
    while r:
        q = old_r // r
        old_r, r = r, old_r - q * r
        old_x, x = x, old_x - q * x
        old_y, y = y, old_y - q * y
    return old_r, old_x, old_y

def inverse(a, m):
    g, x, _ = extended_gcd(a % m, m)
    return x % m if g == 1 else None

units12 = {a: inverse(a, 12) for a in range(1, 12) if inverse(a, 12) is not None}
zero_div = {a: next(b for b in range(1, 12) if a * b % 12 == 0) for a in range(1, 12) if a not in units12}
print("mod 12 inverses:", units12, "  zero divisors (a, partner with a*b = 0):", zero_div)
print("mod 13 inverses:", {a: inverse(a, 13) for a in range(1, 13)})
print("Python agrees: pow(7, -1, 13) =", pow(7, -1, 13))

def solve_linear(a, b, m):
    g = math.gcd(a, m)
    if b % g:
        return []
    x0 = (b // g) * inverse(a // g, m // g) % (m // g)
    return [x0 + k * (m // g) for k in range(g)]
for a, b, m in ((6, 4, 10), (6, 5, 10), (35, 10, 50), (7, 3, 19)):
    print(f"{a}x = {b} (mod {m}): formula {solve_linear(a, b, m)}, brute force {[x for x in range(m) if a * x % m == b % m]}")

def phi(m):
    result, n, p = m, m, 2
    while p * p <= n:
        if n % p == 0:
            while n % p == 0:
                n //= p
            result -= result // p
        p += 1
    return result - result // n if n > 1 else result
print("\nphi(m) for m = 1..20:", [phi(m) for m in range(1, 21)])
print("counts of invertible remainders match:", all(phi(m) == sum(math.gcd(a, m) == 1 for a in range(m)) for m in range(1, 500)))
print("(n-1)! mod n for n = 2..30:", {n: math.factorial(n - 1) % n for n in range(2, 31)})
```

```output
mod 12 inverses: {1: 1, 5: 5, 7: 7, 11: 11}   zero divisors (a, partner with a*b = 0): {2: 6, 3: 4, 4: 3, 6: 2, 8: 3, 9: 4, 10: 6}
mod 13 inverses: {1: 1, 2: 7, 3: 9, 4: 10, 5: 8, 6: 11, 7: 2, 8: 5, 9: 3, 10: 4, 11: 6, 12: 12}
Python agrees: pow(7, -1, 13) = 2
6x = 4 (mod 10): formula [4, 9], brute force [4, 9]
6x = 5 (mod 10): formula [], brute force []
35x = 10 (mod 50): formula [6, 16, 26, 36, 46], brute force [6, 16, 26, 36, 46]
7x = 3 (mod 19): formula [14], brute force [14]

phi(m) for m = 1..20: [1, 1, 2, 2, 4, 2, 6, 4, 6, 4, 10, 4, 12, 6, 8, 8, 16, 6, 18, 8]
counts of invertible remainders match: True
(n-1)! mod n for n = 2..30: {2: 1, 3: 2, 4: 2, 5: 4, 6: 0, 7: 6, 8: 0, 9: 0, 10: 0, 11: 10, 12: 0, 13: 12, 14: 0, 15: 0, 16: 0, 17: 16, 18: 0, 19: 18, 20: 0, 21: 0, 22: 0, 23: 22, 24: 0, 25: 0, 26: 0, 27: 0, 28: 0, 29: 28, 30: 0}
```

Modulo 12 only 1, 5, 7 and 11 have inverses, and each is its own inverse: 5 · 5 = 25 ≡ 1, 7 · 7 = 49 ≡ 1 and 11 · 11 = 121 ≡ 1. The other remainders are zero divisors, each with a partner that multiplies it to 0, such as 2 · 6 and 3 · 4. Modulo the prime 13 every nonzero remainder has an inverse, for example 2 · 7 = 14 ≡ 1, and Python's `pow(a, -1, m)` computes the same thing. 6x ≡ 4 (mod 10) has gcd 2, which divides 4, so it has 2 solutions, 4 and 9. 6x ≡ 5 has none, because 6x is always even and so is every multiple of 10. 35x ≡ 10 (mod 50) has 5 solutions spaced 10 apart. The totient counts agree with the formula for every m below 500. The factorials make Wilson's theorem visible: (n − 1)! mod n is n − 1, which is −1, exactly when n is prime. For composite n it is 0, except at n = 4, where 3! = 6 ≡ 2. This gives a primality test that is correct but useless in practice, because (n − 1)! takes n multiplications.

::: challenge Modular inverse [easy]
Write `mod_inverse(a, m)` returning the inverse of a modulo m as a number in 0..m − 1, or None if it does not exist. Use the extended Euclidean algorithm (`extended_gcd` from the first demo is available, or write your own).
```python starter
def mod_inverse(a, m):
    for x in range(1, m):
        if a * x == 1:
            return x
    return None
```
```python solution
def mod_inverse(a, m):
    old_r, r, old_x, x = a % m, m, 1, 0
    while r:
        q = old_r // r
        old_r, r = r, old_r - q * r
        old_x, x = x, old_x - q * x
    return old_x % m if old_r == 1 else None
```
```python test
assert mod_inverse(3, 7) == 5 and mod_inverse(7, 13) == 2, "Small inverses."
assert mod_inverse(4, 12) is None and mod_inverse(0, 5) is None, "No inverse when the gcd is not 1."
assert mod_inverse(-3, 7) == 2, "Negative a: -3 is 4 mod 7, and 4 * 2 = 8 = 1."
_m = 10**18 + 9
for _a in (2, 12345, 10**17 + 3):
    _x = mod_inverse(_a, _m)
    assert _x is not None and 0 <= _x < _m and _a * _x % _m == 1, "Must work fast for large moduli."
"SUCCESS: You computed modular inverses."
```
Hint: run the extended Euclidean algorithm on (a mod m, m), tracking only the coefficient of a; if the final remainder is 1, that coefficient mod m is the inverse.
:::

## 2. Polynomials modulo a prime: sharing a secret

Because every nonzero remainder modulo a prime p is invertible, algebra modulo p works just like algebra with fractions. In particular, Lagrange interpolation, which uses division, works: through any k points with different x values there is exactly one polynomial of degree less than k. **Shamir's secret sharing** (1979) uses this to split a secret s among n people so that any k of them can recover it, but k − 1 learn nothing at all. Choose a random polynomial of degree k − 1 modulo p whose constant term is s, and give person i the share (i, f(i)). Any k shares determine f, so evaluating it at 0 gives s. With only k − 1 shares, every possible secret is consistent with exactly one polynomial, so all secrets remain equally likely. This is not just "hard to break"; the missing information is simply not there.

::: math
\[ f(x) = s + a_1 x + \dots + a_{k-1} x^{k-1} \bmod p, \qquad s = f(0) = \sum_{j} y_j \prod_{i \ne j} \frac{x_i}{x_i - x_j} \bmod p \]
In code: split a secret into 5 shares with threshold 3 modulo the prime 2⁶¹ − 1, recover it from all 10 groups of 3 shares, show that 2 shares give a wrong answer; then, modulo 11, count how many polynomials fit 2 given shares for each possible secret.
:::

Predict before running: modulo 11, with 2 shares of a degree-2 scheme, how many of the 11 possible secrets remain consistent with what the two people know?

```python type
P = 2 ** 61 - 1

def make_shares(secret, k, n, p, rng):
    coeffs = [secret] + [rng.randrange(p) for _ in range(k - 1)]
    return [(x, sum(c * pow(x, e, p) for e, c in enumerate(coeffs)) % p) for x in range(1, n + 1)]

def recover(shares, p):
    total = 0
    for j, (xj, yj) in enumerate(shares):
        num = den = 1
        for i, (xi, _) in enumerate(shares):
            if i != j:
                num = num * xi % p
                den = den * (xi - xj) % p
        total = (total + yj * num * inverse(den, p)) % p
    return total

rng = random.Random(2024)
secret = 314159265358979
shares = make_shares(secret, 3, 5, P, rng)
for x, y in shares:
    print(f"share {x}: {y}")
groups = list(itertools.combinations(shares, 3))
print(f"recovered from all {len(groups)} groups of 3 shares: {set(recover(g, P) for g in groups)}")
print(f"wrongly 'recovered' from 2 shares: {recover(shares[:2], P)}")

p_small = 11
small_shares = make_shares(7, 3, 5, p_small, random.Random(5))[:2]
counts = {s: sum(all((s + a1 * x + a2 * x * x) % p_small == y for x, y in small_shares) for a1 in range(p_small) for a2 in range(p_small)) for s in range(p_small)}
print(f"\nmod 11, two shares {small_shares}: polynomials consistent with each secret 0..10: {counts}")
```

```output
share 1: 1752890567570852197
share 2: 1560962586597915905
share 3: 1730373225560244054
share 4: 2261122484457836644
share 5: 847367354076999724
recovered from all 10 groups of 3 shares: {314159265358979}
wrongly 'recovered' from 2 shares: 1944818548543788489

mod 11, two shares [(1, 9), (2, 8)]: polynomials consistent with each secret 0..10: {0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1}
```

All 10 groups of three shares recover the same secret, 314159265358979, since three points determine the degree-2 polynomial uniquely and its value at 0 is the secret. Two shares give a number that looks just as random as the shares themselves and has nothing to do with the secret. The small example shows why that is guaranteed, not merely likely. Modulo 11, for each of the 11 possible secrets, exactly one polynomial passes through the two known shares, so the two people's information is consistent with every secret equally, and they know nothing. Each extra unknown coefficient exactly absorbs the uncertainty. This only works because every nonzero number mod 11 can be divided by. Modulo a composite number interpolation can fail, and shares could leak partial information. Shamir's scheme is used to protect master keys, for example in password managers' recovery systems and cryptocurrency wallets.

## 3. The Chinese remainder theorem

A third-century Chinese text, the *Sunzi Suanjing*, asks for a number that leaves remainder 2 on division by 3, remainder 3 by 5 and remainder 2 by 7. The **Chinese remainder theorem** says that when the moduli are pairwise coprime, such a system always has a solution, and it is unique modulo the product of the moduli. To build it, combine one congruence at a time. If x ≡ r₁ (mod m₁) so far, write x = r₁ + m₁t and choose t so that x ≡ r₂ (mod m₂), which needs the inverse of m₁ modulo m₂. When the moduli share factors, the system is solvable only if the remainders agree modulo each gcd, and then the solution is unique modulo the least common multiple. Calendars show this: the traditional Chinese 60-year cycle pairs a 10-year cycle with a 12-year one, and only 60 of the 120 possible pairs ever occur, because 10 and 12 share the factor 2.

::: math
\[ x \equiv r_i \pmod{m_i},\ \gcd(m_i, m_j) = 1 \;\Rightarrow\; \text{a unique } x \bmod M = \prod m_i, \qquad x = \sum_i r_i M_i (M_i^{-1} \bmod m_i), \ M_i = M / m_i \]
In code: solve Sunzi's puzzle; check the solver against brute force on 200 random systems; solve systems whose moduli share factors, consistent and inconsistent; and count the year pairs that occur in a 10-and-12 cycle.
:::

Predict before running: what is the smallest positive answer to Sunzi's puzzle?

```python type
def crt_pair(r1, m1, r2, m2):
    g = math.gcd(m1, m2)
    if (r2 - r1) % g:
        return None
    t = ((r2 - r1) // g) * inverse(m1 // g, m2 // g) % (m2 // g)
    lcm = m1 // g * m2
    return (r1 + m1 * t) % lcm, lcm

def solve_congruences(residues, moduli):
    x, M = 0, 1
    for r, m in zip(residues, moduli):
        result = crt_pair(x, M, r, m)
        if result is None:
            return None
        x, M = result
    return x, M

print("Sunzi: x = 2 (mod 3), 3 (mod 5), 2 (mod 7):", solve_congruences([2, 3, 2], [3, 5, 7]))
M3 = 3 * 5 * 7
print("the explicit formula:", sum(r * (M3 // m) * inverse(M3 // m, m) for r, m in zip([2, 3, 2], [3, 5, 7])) % M3)

rng3 = random.Random(6)
ok = 0
for _ in range(200):
    moduli = rng3.sample([3, 4, 5, 7, 9, 11, 13], 3)
    if any(math.gcd(a, b) > 1 for a, b in itertools.combinations(moduli, 2)):
        moduli = [4, 9, 25]
    residues = [rng3.randrange(m) for m in moduli]
    x, M = solve_congruences(residues, moduli)
    ok += x == next(y for y in range(M) if all(y % m == r for r, m in zip(residues, moduli)))
print(f"200 random coprime systems: CRT matches brute force in {ok}")
print("x = 1 (mod 4), x = 3 (mod 6):", solve_congruences([1, 3], [4, 6]), "   x = 1 (mod 4), x = 2 (mod 6):", solve_congruences([1, 2], [4, 6]))
pairs = {(y % 10, y % 12) for y in range(120)}
print(f"10-year and 12-year cycles: {len(pairs)} of 120 pairs occur, repeating every {math.lcm(10, 12)} years; "
      f"(even, odd) pairs never occur: {not any(a % 2 != b % 2 for a, b in pairs)}")
big = solve_congruences([123, 4567, 89012], [10 ** 3 + 9, 10 ** 4 + 7, 10 ** 5 + 3])
print(f"three remainders modulo three primes near 1,000, 10,000 and 100,000 fix a number below {big[1]:,}: {big[0]:,}")
```

```output
Sunzi: x = 2 (mod 3), 3 (mod 5), 2 (mod 7): (23, 105)
the explicit formula: 23
200 random coprime systems: CRT matches brute force in 200
x = 1 (mod 4), x = 3 (mod 6): (9, 12)    x = 1 (mod 4), x = 2 (mod 6): None
10-year and 12-year cycles: 60 of 120 pairs occur, repeating every 60 years; (even, odd) pairs never occur: True
three remainders modulo three primes near 1,000, 10,000 and 100,000 fix a number below 1,009,736,591,189: 391,187,524,283
```

Sunzi's number is 23: 23 = 7 · 3 + 2 = 4 · 5 + 3 = 3 · 7 + 2, and the solution repeats every 3 · 5 · 7 = 105. The step-by-step solver and the explicit formula, which builds one term per modulus that is 1 for its own modulus and 0 for the others, give the same answer. Against brute force the solver is right on all 200 random systems. With moduli sharing a factor, x ≡ 1 (mod 4) and x ≡ 3 (mod 6) agree modulo gcd 2, since both say x is odd, so the answer 9 is unique modulo lcm(4, 6) = 12. x ≡ 1 (mod 4) and x ≡ 2 (mod 6) contradict each other about parity and have no solution. The year cycles behave the same way. Since 10 and 12 are both even, a year's two positions always have the same parity, so only 60 of the 120 pairs occur and the calendar repeats every 60 years, not 120. Finally, three small remainders pin down a number below about 10¹² exactly, which is the idea behind the next section.

::: challenge Chinese remainder theorem [medium]
Write `crt(residues, moduli)` for pairwise coprime moduli, returning the unique x with 0 ≤ x < ∏ moduli and x ≡ residues[i] (mod moduli[i]) for every i. Combine the congruences one at a time, using a modular inverse at each step (you may use `pow(a, -1, m)`).
```python starter
def crt(residues, moduli):
    M = 1
    for m in moduli:
        M *= m
    return sum(residues) % M
```
```python solution
def crt(residues, moduli):
    x, M = 0, 1
    for r, m in zip(residues, moduli):
        t = (r - x) * pow(M, -1, m) % m
        x += M * t
        M *= m
    return x % M
```
```python test
import random as _random
assert crt([2, 3, 2], [3, 5, 7]) == 23, "Sunzi's puzzle."
assert crt([0, 0], [4, 9]) == 0 and crt([3], [10]) == 3, "Simple cases."
_rng = _random.Random(3)
for _ in range(100):
    _mods = [8, 9, 25, 7, 11]
    _x = _rng.randrange(8 * 9 * 25 * 7 * 11)
    assert crt([_x % _m for _m in _mods], _mods) == _x, "The remainders must determine the number."
_big = [10**9 + 7, 10**9 + 9, 998244353]
_y = 123456789012345678901234567
assert crt([_y % _m for _m in _big], _big) == _y, "Large moduli."
"SUCCESS: You implemented the Chinese remainder theorem."
```
Hint: with x correct modulo M so far, choose t = (r − x)·M⁻¹ mod m, so that x + M·t is also correct modulo m, then multiply M by m.
:::

## 4. Computing with remainders

The Chinese remainder theorem turns one calculation with huge numbers into many calculations with small ones. To find an integer result that is known to lie between −B and B, compute it modulo several primes whose product exceeds 2B, which is easy because remainders never grow, and reassemble the answer with the CRT. The separate calculations are independent and can run in parallel. This is how computer algebra systems compute exact determinants of integer matrices. Gaussian elimination modulo p needs only additions, multiplications and inverses mod p, and **Hadamard's inequality**, |det A| ≤ ∏ ‖rowᵢ‖, says how many primes are needed. Floating-point elimination, by contrast, keeps only about 16 significant digits, and an exact determinant can have far more.

::: math
\[ |\det A| \le \prod_i \lVert a_i \rVert \ (\text{Hadamard}), \qquad \prod_j p_j > 2\,\text{bound} \;\Rightarrow\; \det A = \mathrm{CRT}(\det A \bmod p_j) \text{ (as a signed residue)} \]
In code: multiply two 60-digit numbers using only their remainders modulo primes near 10⁹; compute the determinant of a 25 × 25 integer matrix modulo enough such primes, reassemble it with the CRT, and compare with exact fraction-based elimination and with NumPy's floating-point determinant.
:::

Predict before running: the determinant of a 25 × 25 matrix with entries up to 1,000 has dozens of digits. How many of them will NumPy's floating-point answer get right?

```python type
def is_prime(n):
    if n < 2:
        return False
    return all(n % d for d in range(2, int(n ** 0.5) + 1))

primes = []
cand = 10 ** 9
while len(primes) < 30:
    cand -= 1
    if is_prime(cand):
        primes.append(cand)

a_big = random.Random(1).randrange(10 ** 59, 10 ** 60)
b_big = random.Random(2).randrange(10 ** 59, 10 ** 60)
k = 14
prod_residues = [(a_big % p) * (b_big % p) % p for p in primes[:k]]
x, M = solve_congruences(prod_residues, primes[:k])
print(f"60-digit x 60-digit product from {k} remainders mod primes near 10^9: correct = {x == a_big * b_big}  ({len(str(a_big * b_big))} digits; product of the primes has {len(str(M))} digits)")

def det_mod_p(A, p):
    A = [[v % p for v in row] for row in A]
    n, det = len(A), 1
    for c in range(n):
        piv = next((r for r in range(c, n) if A[r][c]), None)
        if piv is None:
            return 0
        if piv != c:
            A[c], A[piv] = A[piv], A[c]; det = -det
        det = det * A[c][c] % p
        inv_ = inverse(A[c][c], p)
        for r in range(c + 1, n):
            f = A[r][c] * inv_ % p
            if f:
                A[r] = [(vr - f * vc) % p for vr, vc in zip(A[r], A[c])]
    return det % p

def det_exact(A):
    A = [[Fraction(v) for v in row] for row in A]
    n, det = len(A), Fraction(1)
    for c in range(n):
        piv = next((r for r in range(c, n) if A[r][c] != 0), None)
        if piv is None:
            return 0
        if piv != c:
            A[c], A[piv] = A[piv], A[c]; det = -det
        det *= A[c][c]
        for r in range(c + 1, n):
            f = A[r][c] / A[c][c]
            A[r] = [vr - f * vc for vr, vc in zip(A[r], A[c])]
    return int(det)

rng4 = random.Random(9)
n = 25
A = [[rng4.randint(-1000, 1000) for _ in range(n)] for _ in range(n)]
hadamard = math.prod(math.sqrt(sum(v * v for v in row)) for row in A)
need, prod_p = 0, 1
while prod_p <= 2 * hadamard:
    prod_p *= primes[need]; need += 1
residues = [det_mod_p(A, p) for p in primes[:need]]
x, M = solve_congruences(residues, primes[:need])
det_crt = x if x <= M // 2 else x - M
det_true = det_exact(A)
det_float = np.linalg.det(np.array(A, dtype=float))
print(f"\nHadamard bound about 10^{math.log10(hadamard):.1f}; primes needed: {need}")
print(f"determinant via CRT:     {det_crt}")
print(f"exact (fractions) agree: {det_crt == det_true};  digits: {len(str(abs(det_true)))}")
print(f"NumPy float determinant: {det_float:.15e}")
s_true, s_float = str(abs(det_true)), f"{abs(det_float):.25e}".replace(".", "")
print(f"leading digits that agree: {next((i for i, (u, v) in enumerate(zip(s_true, s_float)) if u != v), len(s_true))}; relative error {abs(det_float - det_true) / abs(det_true):.1e}")
```

```output
60-digit x 60-digit product from 14 remainders mod primes near 10^9: correct = True  (120 digits; product of the primes has 126 digits)

Hadamard bound about 10^86.9; primes needed: 10
determinant via CRT:     836789480452807861422328920439679755940167056311553531263227176705628713493855766
exact (fractions) agree: True;  digits: 81
NumPy float determinant: 8.367894804528263e+80
leading digits that agree: 13; relative error 2.2e-14
```

Fourteen remainders, each below 10⁹, reconstruct the 120-digit product of two 60-digit numbers exactly, because the product of the 14 primes has more digits than the answer. Every multiplication along the way involved numbers below 10¹⁸. For the 25 × 25 matrix, Hadamard's bound says the determinant is at most about 10⁸⁷, so 10 primes near 10⁹, whose product exceeds twice that, are enough. The actual determinant has 81 digits. Elimination modulo each prime, followed by the CRT, gives a determinant that agrees exactly with slow elimination using fractions, whose intermediate numerators and denominators grow large. NumPy's floating-point determinant has the right size and sign, and its relative error is tiny, but only its first 14 digits are correct. The remaining digits are lost to rounding. For exact work, such as deciding whether a matrix is singular or computing in number theory and cryptography, modular methods are the standard tool, and the CRT is what makes them exact.

## 5. Matrix inverses mod 26: the Hill cipher

The **Hill cipher** (1929) encrypts letters (A = 0, …, Z = 25) in blocks of two by multiplying each block by a 2 × 2 key matrix K modulo 26. Decryption multiplies by K⁻¹ mod 26, which exists exactly when det K has an inverse modulo 26, that is, when det K is odd and not a multiple of 13. Then K⁻¹ = (det K)⁻¹ · adj K, with the adjugate swapping the diagonal entries and negating the others, just as for ordinary 2 × 2 matrices. The Chinese remainder theorem counts the valid keys: a matrix is invertible mod 26 exactly when it is invertible mod 2 and mod 13, so the count is the product of the counts for 2 and 13. Linearity is also the cipher's weakness. If an attacker knows two plaintext blocks P and their ciphertext blocks C = KP, and P is invertible, then K = CP⁻¹ (mod 26): a few known letters reveal the whole key.

::: math
\[ c = K p \bmod 26, \qquad K^{-1} = (\det K)^{-1} \begin{pmatrix} d & -b \\ -c & a \end{pmatrix} \bmod 26, \qquad \#GL_2(\mathbb{Z}_{26}) = \#GL_2(\mathbb{Z}_2) \cdot \#GL_2(\mathbb{Z}_{13}) \]
In code: count invertible 2 × 2 matrices mod 26 by brute force over all 456,976 and compare with the CRT product; encrypt and decrypt a message; then recover the key from four letters of known plaintext and their ciphertext, moving along the message until the plaintext matrix is invertible.
:::

Predict before running: what fraction of all 2 × 2 matrices mod 26 can be used as Hill keys?

```python type
vals = np.arange(26)
a_, b_, c_, d_ = np.meshgrid(vals, vals, vals, vals, indexing="ij")
dets = (a_ * d_ - b_ * c_) % 26
invertible = (dets % 2 == 1) & (dets % 13 != 0)
def gl2_count(p):
    return (p * p - 1) * (p * p - p)
print(f"invertible 2x2 matrices mod 26: {int(invertible.sum()):,} of {26 ** 4:,} ({invertible.mean():.1%});  "
      f"CRT: {gl2_count(2)} x {gl2_count(13):,} = {gl2_count(2) * gl2_count(13):,}")

def mat_inv_mod(K, m):
    det = int(round(K[0, 0] * K[1, 1] - K[0, 1] * K[1, 0])) % m
    d_inv = inverse(det, m)
    if d_inv is None:
        return None
    adj = np.array([[K[1, 1], -K[0, 1]], [-K[1, 0], K[0, 0]]])
    return (d_inv * adj) % m

to_nums = lambda s: [ord(ch) - 65 for ch in s]
to_text = lambda v: "".join(chr(int(x) + 65) for x in v)
def hill(text, K):
    v = np.array(to_nums(text)).reshape(-1, 2).T
    return to_text((K @ v % 26).T.ravel())

K = np.array([[3, 3], [2, 5]])
K_inv = mat_inv_mod(K, 26)
plain = "THEQUICKBROWNFOXJUMPSOVERTHELAZYDOGX"
cipher = hill(plain, K)
print(f"\nkey {K.tolist()}, det {int(np.round(np.linalg.det(K))) % 26}, inverse key {K_inv.tolist()}")
print("plaintext: ", plain)
print("ciphertext:", cipher)
print("decrypted: ", hill(cipher, K_inv))
print("a key with even determinant, [[2, 4], [1, 3]], has an inverse:", mat_inv_mod(np.array([[2, 4], [1, 3]]), 26) is not None)

print()
for start in range(0, len(plain) - 3, 2):
    P_blocks = np.array(to_nums(plain[start:start + 4])).reshape(2, 2).T
    P_inv = mat_inv_mod(P_blocks, 26)
    det_P = int(P_blocks[0, 0] * P_blocks[1, 1] - P_blocks[0, 1] * P_blocks[1, 0]) % 26
    print(f"known plaintext '{plain[start:start + 4]}' -> '{cipher[start:start + 4]}': determinant {det_P} mod 26, invertible: {P_inv is not None}")
    if P_inv is not None:
        break
C_blocks = np.array(to_nums(cipher[start:start + 4])).reshape(2, 2).T
K_found = C_blocks @ P_inv % 26
print(f"recovered key {K_found.tolist()}; decrypts the rest: {hill(cipher, mat_inv_mod(K_found, 26))}")
```

```output
invertible 2x2 matrices mod 26: 157,248 of 456,976 (34.4%);  CRT: 6 x 26,208 = 157,248

key [[3, 3], [2, 5]], det 9, inverse key [[15, 17], [20, 9]]
plaintext:  THEQUICKBROWNFOXJUMPSOVERTHELAZYDOGX
ciphertext: AVIKGCKCCJEICZHNJODVSCXKEZHIHWROZYJX
decrypted:  THEQUICKBROWNFOXJUMPSOVERTHELAZYDOGX
a key with even determinant, [[2, 4], [1, 3]], has an inverse: False

known plaintext 'THEQ' -> 'AVIK': determinant 16 mod 26, invertible: False
known plaintext 'EQUI' -> 'IKGC': determinant 24 mod 26, invertible: False
known plaintext 'UICK' -> 'GCKC': determinant 2 mod 26, invertible: False
known plaintext 'CKBR' -> 'KCCJ': determinant 24 mod 26, invertible: False
known plaintext 'BROW' -> 'CJEI': determinant 18 mod 26, invertible: False
known plaintext 'OWNF' -> 'EICZ': determinant 18 mod 26, invertible: False
known plaintext 'NFOX' -> 'CZHN': determinant 21 mod 26, invertible: True
recovered key [[3, 3], [2, 5]]; decrypts the rest: THEQUICKBROWNFOXJUMPSOVERTHELAZYDOGX
```

Brute force over all 456,976 matrices finds 157,248 invertible ones, about 34%, and the CRT predicts exactly that number as 6 × 26,208, the count modulo 2 times the count modulo 13. Two independent conditions, odd determinant and determinant not divisible by 13, each remove part of the matrices, which is why only about a third survive. The key [[3, 3], [2, 5]] has determinant 9, which is invertible mod 26 (9 · 3 = 27 ≡ 1), and its inverse matrix turns the ciphertext back into the message exactly. A key with even determinant would scramble messages so that some different plaintexts collide, and it cannot be decrypted. The known-plaintext attack needs just four letters and their encryption, provided their matrix is invertible mod 26. "THEQ" is not, since its determinant is 16, which is even, and neither are the next five pairs of blocks, whose determinants 24, 2, 24, 18 and 18 are all even. "NFOX", with determinant 21, is invertible, and K = CP⁻¹ then recovers the key [[3, 3], [2, 5]] exactly and decrypts everything. Hill's cipher hides letter frequencies better than a simple substitution cipher, but its linearity is fatal. Modern ciphers mix linear steps like this with non-linear ones.

## Reference: modular inverses and the Chinese remainder theorem

- a⁻¹ mod m exists iff gcd(a, m) = 1, found by extended Euclid (or `pow(a, -1, m)`); otherwise a is a zero divisor.
- ax ≡ b (mod m) is solvable iff g = gcd(a, m) divides b, with g solutions; φ(m) counts invertible remainders.
- Wilson: (p − 1)! ≡ −1 (mod p) exactly for primes.
- Mod a prime every nonzero element is invertible (a field): interpolation works, so Shamir's k-of-n secret sharing is perfectly secure.
- CRT: coprime moduli ⇒ a unique solution mod ∏mᵢ; shared factors ⇒ solvable iff consistent mod each gcd, unique mod the lcm.
- Multi-modular computation: compute mod many primes and reassemble; exact determinants with Hadamard's bound.
- Hill cipher: keys invertible mod 26; linearity allows a known-plaintext attack, K = CP⁻¹.

As a transfer task, choose three people you trust, split a short number (such as a four-digit code) into three shares with a threshold of 2 using a straight line modulo 10,007 worked by hand or in code, and check that any two shares recover it while one share is consistent with every possible code. The next lesson builds on inverses and remainders to make public-key cryptography: fast exponentiation, Fermat and RSA.
