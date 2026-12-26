# Fast exponentiation, Fermat and RSA

Public-key cryptography lets two strangers communicate secretly without ever having met to agree on a key. Anyone can encrypt a message to you using your public key, but only you can decrypt it. The best-known scheme, **RSA** (Rivest, Shamir and Adleman, 1977), is built entirely from the ideas of the last three lessons: remainders, inverses and the Chinese remainder theorem, plus two more. **Fast exponentiation** computes enormous powers modulo n in a few hundred steps. **Fermat's little theorem** says that raising to the power p − 1 modulo a prime p always gives 1. Together they make it easy to find large primes and to encrypt and decrypt, while the security rests on a problem nobody knows how to solve quickly: factorising the product of two large primes.

This lesson computes powers by repeated squaring; proves and tests Fermat's and Euler's theorems and studies the order of each remainder; tests large numbers for primality, meeting the **Carmichael numbers** that fool Fermat's test and the **Miller–Rabin** test that is not fooled; generates real 1,024-bit RSA keys, encrypts, decrypts and signs; and breaks RSA when it is used carelessly.

Prerequisites: [modular inverses and the Chinese remainder theorem](#/notebook-lab?lesson=math-modular-inverses-and-crt), [modular arithmetic](#/notebook-lab?lesson=math-modular-arithmetic) and [divisibility, primes and the Euclidean algorithm](#/notebook-lab?lesson=math-divisibility-and-gcd). Run the demos in order: the first one imports the libraries the rest use.

## 1. Fast exponentiation

Computing a^e mod m by multiplying by a, e times, is hopeless when e has hundreds of digits. **Repeated squaring** uses the binary digits of e instead. Squaring a again and again gives a, a², a⁴, a⁸, …, each from the one before, and a^e is the product of those powers whose bits are 1 in e. For example, 13 = 1101 in binary, so a¹³ = a⁸ · a⁴ · a. Reducing mod m after every multiplication keeps the numbers small. The total work is at most two multiplications per bit, about 2 log₂ e instead of e. Python's built-in `pow(a, e, m)` does exactly this. The same idea computes powers of anything that can be multiplied, such as matrices. Since the matrix [[1, 1], [1, 0]] raised to the n gives Fibonacci numbers, F(10¹⁸) mod a prime takes about a hundred matrix multiplications.

::: math
\[ e = \sum_i b_i 2^i \;\Rightarrow\; a^e = \prod_{i:\, b_i = 1} a^{2^i}, \qquad \text{multiplications} \le 2 \lfloor \log_2 e \rfloor + 1, \qquad \begin{pmatrix} 1 & 1 \\ 1 & 0 \end{pmatrix}^n = \begin{pmatrix} F_{n+1} & F_n \\ F_n & F_{n-1} \end{pmatrix} \]
In code: trace 3¹³ mod 100 by repeated squaring; count multiplications for exponents up to 10¹⁰⁰ and check against `pow`; and compute F(10¹⁸) mod 1,000,000,007 by matrix squaring, checking the method on small n.
:::

Predict before running: how many multiplications does repeated squaring need for an exponent of 10¹⁰⁰?

```python type
import itertools
import math
import random
import hashlib
import numpy as np
import pandas as pd

def power_mod(b, e, m, trace=False):
    result, mults, b = 1, 0, b % m
    while e:
        if e & 1:
            result = result * b % m; mults += 1
            if trace: print(f"  bit 1: multiply result by {b:>2} -> {result:>2}")
        elif trace:
            print(f"  bit 0: skip              result {result:>2}")
        e >>= 1
        if e:
            b = b * b % m; mults += 1
    return result, mults

print("3^13 mod 100, reading 13 = 0b1101 from the right (the base is squared between bits):")
r, k = power_mod(3, 13, 100, trace=True)
print(f"result {r} with {k} multiplications; check: 3**13 % 100 = {3 ** 13 % 100}")

rows = []
m = 2 ** 127 - 1
for e in (13, 1000, 2 ** 64 - 1, 10 ** 30, 10 ** 100):
    r, k = power_mod(7, e, m)
    rows.append({"exponent": f"{e:.3g}" if e > 10 ** 6 else e, "bits": e.bit_length(), "ones in binary": bin(e).count("1"),
                 "multiplications": k, "matches pow": r == pow(7, e, m)})
print(pd.DataFrame(rows).to_string(index=False))

def mat_mult(A, B, mod):
    return [[(A[0][0] * B[0][0] + A[0][1] * B[1][0]) % mod, (A[0][0] * B[0][1] + A[0][1] * B[1][1]) % mod],
            [(A[1][0] * B[0][0] + A[1][1] * B[1][0]) % mod, (A[1][0] * B[0][1] + A[1][1] * B[1][1]) % mod]]

def fib_mod(n, mod):
    result, base, mults = [[1, 0], [0, 1]], [[1, 1], [1, 0]], 0
    while n:
        if n & 1:
            result = mat_mult(result, base, mod); mults += 1
        n >>= 1
        if n:
            base = mat_mult(base, base, mod); mults += 1
    return result[0][1], mults

fibs = [0, 1]
for _ in range(200):
    fibs.append(fibs[-1] + fibs[-2])
P7 = 1_000_000_007
print(f"\nmatrix method matches F(n) mod p for n < 200: {all(fib_mod(n, P7)[0] == fibs[n] % P7 for n in range(200))}")
f, k = fib_mod(10 ** 18, P7)
print(f"F(10^18) mod 1,000,000,007 = {f}, using {k} matrix multiplications")
```

```output
3^13 mod 100, reading 13 = 0b1101 from the right (the base is squared between bits):
  bit 1: multiply result by  3 ->  3
  bit 0: skip              result  3
  bit 1: multiply result by 81 -> 43
  bit 1: multiply result by 61 -> 23
result 23 with 6 multiplications; check: 3**13 % 100 = 23
exponent  bits  ones in binary  multiplications  matches pow
      13     4               3                6         True
    1000    10               6               15         True
1.84e+19    64              64              127         True
   1e+30   100              37              136         True
  1e+100   333             105              437         True

matrix method matches F(n) mod p for n < 200: True
F(10^18) mod 1,000,000,007 = 209783453, using 83 matrix multiplications
```

The trace shows 13 = 1101 being read from the right. The result picks up 3, then 3⁴ = 81 and 3⁸ ≡ 61 (mod 100), skipping 3² because that bit is 0, and their product gives 3¹³ ≡ 23 (mod 100) after 6 multiplications instead of 12. The table shows the work growing with the number of bits, not the size of the exponent. An exponent of 10¹⁰⁰, which has 333 bits, needs only 437 multiplications, and the answer matches Python's `pow` every time. Multiplying 10¹⁰⁰ times would take longer than the age of the universe on any computer. The matrix version computes the Fibonacci number F(10¹⁸) modulo a prime with 83 two-by-two matrix multiplications, even though F(10¹⁸) itself has about 2 × 10¹⁷ digits. Every step of RSA below is one of these fast powers.

::: challenge Square and multiply [easy]
Write `power_mod(base, exp, mod)` returning base^exp mod mod for exp ≥ 0 and mod ≥ 2, without calling `pow` or `**`. Read the bits of exp from the lowest: multiply the result by the current base when the bit is 1, and square the base after each bit.
```python starter
def power_mod(base, exp, mod):
    result = 1
    for _ in range(min(exp, 10000)):
        result = result * base % mod
    return result
```
```python solution
def power_mod(base, exp, mod):
    result, base = 1, base % mod
    while exp:
        if exp & 1:
            result = result * base % mod
        base = base * base % mod
        exp >>= 1
    return result % mod
```
```python test
import random as _random
assert power_mod(3, 13, 100) == 23 and power_mod(2, 0, 7) == 1, "Small cases."
assert power_mod(5, 3, 2) == 1 and power_mod(10, 5, 10) == 0, "Edge cases."
_rng = _random.Random(4)
for _ in range(50):
    _b, _e, _m = _rng.randrange(10**30), _rng.randrange(10**60), _rng.randrange(2, 10**30)
    assert power_mod(_b, _e, _m) == pow(_b, _e, _m), "Must handle huge exponents."
"SUCCESS: You implemented fast exponentiation."
```
Hint: loop while exp > 0, use `exp & 1` to test the lowest bit and `exp >>= 1` to drop it.
:::

## 2. Fermat's little theorem and orders

**Fermat's little theorem** says that if p is prime and p does not divide a, then a^{p−1} ≡ 1 (mod p). Here is why. Multiplying the nonzero remainders 1, 2, …, p − 1 by a just shuffles them, since a is invertible and so no two products are equal. So the product of all of them is unchanged, a^{p−1} · (p − 1)! ≡ (p − 1)!, and cancelling the invertible (p − 1)! leaves a^{p−1} ≡ 1. The same argument with the φ(n) invertible remainders modulo any n gives **Euler's theorem**, a^{φ(n)} ≡ 1 for gcd(a, n) = 1. The smallest positive k with a^k ≡ 1 is the **order** of a. It always divides φ(n), because the powers of a cycle with period equal to the order. Modulo a prime, some remainders have the largest possible order, p − 1, and their powers run through every nonzero remainder. They are called **primitive roots**.

::: math
\[ a^{p-1} \equiv 1 \pmod p, \qquad a^{\varphi(n)} \equiv 1 \pmod n \ \ (\gcd(a, n) = 1), \qquad \operatorname{ord}_n(a) \mid \varphi(n) \]
In code: show that multiplying by 5 shuffles the remainders mod 13; check Fermat's theorem for every a and every prime below 200 and Euler's theorem for every n below 200; tabulate the order of each remainder mod 13; and count the primitive roots for several primes.
:::

Predict before running: modulo 13, which orders can a remainder have?

```python type
p = 13
print("1..12 times 5 mod 13:", [5 * k % p for k in range(1, p)], " is a shuffle:", sorted(5 * k % p for k in range(1, p)) == list(range(1, p)))

def is_prime_small(n):
    return n > 1 and all(n % d for d in range(2, int(n ** 0.5) + 1))
def phi(n):
    return sum(math.gcd(a, n) == 1 for a in range(1, n + 1))
primes_200 = [q for q in range(2, 200) if is_prime_small(q)]
print(f"Fermat: a^(p-1) = 1 for every a and every prime p < 200: {all(pow(a, q - 1, q) == 1 for q in primes_200 for a in range(1, q))}")
print(f"Euler: a^phi(n) = 1 for every unit a and every n < 200: {all(pow(a, phi(n), n) == 1 for n in range(2, 200) for a in range(1, n) if math.gcd(a, n) == 1)}")

def order(a, n):
    k, x = 1, a % n
    while x != 1:
        x, k = x * a % n, k + 1
    return k
orders13 = {a: order(a, 13) for a in range(1, 13)}
print("\norders mod 13:", orders13)
print("powers of 2 mod 13:", [pow(2, k, 13) for k in range(1, 13)])
rows = []
for q in (7, 13, 23, 31, 41, 101):
    roots = [a for a in range(1, q) if order(a, q) == q - 1]
    rows.append({"p": q, "p - 1": q - 1, "primitive roots": len(roots), "phi(p - 1)": phi(q - 1), "smallest": roots[0]})
print(pd.DataFrame(rows).to_string(index=False))
print("561 = 3 x 11 x 17 is composite, yet 2^560 mod 561 =", pow(2, 560, 561))
```

```output
1..12 times 5 mod 13: [5, 10, 2, 7, 12, 4, 9, 1, 6, 11, 3, 8]  is a shuffle: True
Fermat: a^(p-1) = 1 for every a and every prime p < 200: True
Euler: a^phi(n) = 1 for every unit a and every n < 200: True

orders mod 13: {1: 1, 2: 12, 3: 3, 4: 6, 5: 4, 6: 12, 7: 12, 8: 4, 9: 3, 10: 6, 11: 12, 12: 2}
powers of 2 mod 13: [2, 4, 8, 3, 6, 12, 11, 9, 5, 10, 7, 1]
  p  p - 1  primitive roots  phi(p - 1)  smallest
  7      6                2           2         3
 13     12                4           4         2
 23     22               10          10         5
 31     30                8           8         3
 41     40               16          16         6
101    100               40          40         2
561 = 3 x 11 x 17 is composite, yet 2^560 mod 561 = 1
```

Multiplying by 5 sends 1, 2, …, 12 to the same twelve numbers in a different order, which is the whole proof of Fermat's theorem in one line of output. The theorem holds for every a and every prime below 200, and Euler's version for every invertible remainder modulo every n below 200. The orders modulo 13 are 1, 2, 3, 4, 6 and 12, exactly the divisors of 12, and no other value appears. The remainders of order 12, such as 2, are primitive roots: the powers of 2 run through all twelve nonzero remainders before returning to 1. For every prime in the table there are exactly φ(p − 1) primitive roots, which is a theorem. The last line is a warning. The composite number 561 also gives 2⁵⁶⁰ ≡ 1, so the converse of Fermat's theorem is false. The next section deals with this.

## 3. Testing primality

Fermat's theorem gives a test: if a^{n−1} mod n is not 1, then n is certainly composite, without finding any factor. If it is 1, n is probably prime. Unfortunately, some composite numbers pass for every a coprime to them. These **Carmichael numbers**, 561 = 3 · 11 · 17 being the smallest, are exactly the squarefree composites n for which p − 1 divides n − 1 for every prime p dividing n (**Korselt's criterion**), and there are infinitely many. The **Miller–Rabin** test closes the gap. Write n − 1 = 2^s d with d odd. Modulo a prime, the only square roots of 1 are ±1, so the sequence a^d, a^{2d}, …, a^{2^s d} must either start at 1 or reach −1 before it reaches 1. A composite n fails this for at least three quarters of all bases a, so 40 random bases leave a false positive chance below 4⁻⁴⁰ ≈ 10⁻²⁴. Since primes near N occur about once every ln N numbers, a random search finds a large prime quickly.

::: math
\[ n - 1 = 2^s d: \quad a^d \equiv 1 \ \text{ or } \ a^{2^r d} \equiv -1 \text{ for some } 0 \le r < s \quad (\text{if } n \text{ is prime}), \qquad P(\text{composite passes } k \text{ bases}) \le 4^{-k} \]
In code: list the composites below 100,000 that fool Fermat's test with base 2, and the Carmichael numbers by Korselt's criterion; run Miller–Rabin on them; find the largest fraction of misleading bases for any odd composite below 3,000; and generate a random 512-bit prime, counting how many candidates are tested.
:::

Predict before running: when searching odd 512-bit numbers at random, about how many will be tested before a prime is found?

```python type
def miller_rabin(n, bases):
    if n < 2:
        return False
    for small in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        if n % small == 0:
            return n == small
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2; s += 1
    for a in bases:
        x = pow(a, d, n)
        if x in (1, n - 1):
            continue
        for _ in range(s - 1):
            x = x * x % n
            if x == n - 1:
                break
        else:
            return False
    return True

def strong_liar(a, n):
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2; s += 1
    x = pow(a, d, n)
    if x in (1, n - 1):
        return True
    for _ in range(s - 1):
        x = x * x % n
        if x == n - 1:
            return True
    return False

N3 = 100_000
spf = list(range(N3 + 1))
for i in range(2, int(N3 ** 0.5) + 1):
    if spf[i] == i:
        for j in range(i * i, N3 + 1, i):
            if spf[j] == j:
                spf[j] = i
def factors(n):
    out = []
    while n > 1:
        out.append(spf[n]); n //= spf[n]
    return out
fermat_liars = [n for n in range(3, N3, 2) if spf[n] != n and pow(2, n - 1, n) == 1]
carmichael = [n for n in range(3, N3, 2) if spf[n] != n and len(set(factors(n))) == len(factors(n)) and all((n - 1) % (q - 1) == 0 for q in factors(n))]
first12 = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]
print(f"odd composites below 100,000 passing Fermat base 2: {len(fermat_liars)}, first {fermat_liars[:8]}")
print(f"Carmichael numbers below 100,000 ({len(carmichael)}): {carmichael}")
print(f"Miller-Rabin (first 12 prime bases) calls any of them prime: {any(miller_rabin(n, first12) for n in fermat_liars + carmichael)}")
print(f"Miller-Rabin agrees with the sieve on every n < 100,000: {all(miller_rabin(n, first12) == (n > 1 and spf[n] == n) for n in range(N3))}")

worst = max(((sum(strong_liar(a, n) for a in range(1, n)) / (n - 1), n) for n in range(9, 3000, 2) if spf[n] != n))
print(f"largest fraction of strong liars for odd composites below 3,000: {worst[0]:.4f} at n = {worst[1]}  (bound 1/4)")

rng3 = random.Random(512)
tried = 0
while True:
    cand = rng3.getrandbits(512) | (1 << 511) | 1
    tried += 1
    if miller_rabin(cand, [rng3.randrange(2, cand - 1) for _ in range(40)]):
        break
print(f"\nrandom 512-bit prime found after testing {tried} odd candidates (expected about ln(2^512)/2 = {512 * math.log(2) / 2:.0f}):")
print(cand)
```

```output
odd composites below 100,000 passing Fermat base 2: 78, first [341, 561, 645, 1105, 1387, 1729, 1905, 2047]
Carmichael numbers below 100,000 (16): [561, 1105, 1729, 2465, 2821, 6601, 8911, 10585, 15841, 29341, 41041, 46657, 52633, 62745, 63973, 75361]
Miller-Rabin (first 12 prime bases) calls any of them prime: False
Miller-Rabin agrees with the sieve on every n < 100,000: True
largest fraction of strong liars for odd composites below 3,000: 0.2500 at n = 9  (bound 1/4)

random 512-bit prime found after testing 209 odd candidates (expected about ln(2^512)/2 = 177):
9126290424876938206111943938048454042020882969304465150535200340445499473167184136156464599115225675182993385146147507787420781218859299566458384824887317
```

Below 100,000 there are 78 odd composites that pass Fermat's test with base 2, starting with 341 = 11 · 31, and 16 Carmichael numbers, starting with 561, 1105 and 1729, which pass it for every coprime base. Miller–Rabin with the first twelve prime bases rejects all of them and agrees with the sieve on every number below 100,000. With those twelve bases it is in fact proven correct for every n below about 3 × 10²⁴. The largest fraction of misleading bases among odd composites below 3,000 is exactly 1/4, at n = 9, matching the bound. A random 512-bit prime turns up after testing 209 odd candidates, close to the expected ln(2⁵¹²)/2 ≈ 177 for odd numbers; any single search can be luckier or unluckier. The printed number is prime with overwhelming certainty, and finding it took a fraction of a second. Factorising a product of two such primes, by contrast, is beyond any known computer.

::: challenge Miller–Rabin [medium]
Write `is_probable_prime(n)` returning True for primes and False for composites, using the Miller–Rabin test with the bases 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31 and 37 (which is exact for n below 3 × 10²⁴). Handle n < 2 and small primes directly, write n − 1 = 2^s·d with d odd, and for each base check whether a^d ≡ 1 or a^(2^r·d) ≡ −1 for some r < s.
```python starter
def is_probable_prime(n):
    if n < 2:
        return False
    if n in (2, 3):
        return True
    return pow(2, n - 1, n) == 1
```
```python solution
def is_probable_prime(n):
    bases = (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37)
    if n < 2:
        return False
    for b in bases:
        if n % b == 0:
            return n == b
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2
        s += 1
    for a in bases:
        x = pow(a, d, n)
        if x in (1, n - 1):
            continue
        for _ in range(s - 1):
            x = x * x % n
            if x == n - 1:
                break
        else:
            return False
    return True
```
```python test
assert [n for n in range(60) if is_probable_prime(n)] == [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59], "Small primes."
assert not any(is_probable_prime(n) for n in (341, 561, 1105, 1729, 2465, 2821, 6601, 8911)), "Fermat pseudoprimes and Carmichael numbers are composite."
assert is_probable_prime(2**61 - 1) and is_probable_prime(10**18 + 9), "Large primes."
assert not is_probable_prime((2**31 - 1) * (2**61 - 1)) and not is_probable_prime(3215031751), "Large composites, including a strong pseudoprime to bases 2, 3, 5 and 7."
"SUCCESS: You implemented the Miller-Rabin test."
```
Hint: after computing x = pow(a, d, n), square it up to s − 1 times looking for n − 1; if you never see 1 or n − 1 in the right places, n is composite.
:::

## 4. RSA

To make an RSA key, choose two large random primes p and q and multiply them to get the **modulus** n = pq. Choose a public exponent e, usually 65,537, with no factor in common with (p − 1)(q − 1), and compute the private exponent d = e⁻¹ mod (p − 1)(q − 1) with the extended Euclidean algorithm. Publish (n, e) and keep d secret. A message, turned into a number m < n, is encrypted as c = m^e mod n and decrypted as m = c^d mod n. It works because ed = 1 + k(p − 1)(q − 1), so m^{ed} = m · (m^{p−1})^{k(q−1)} ≡ m modulo p by Fermat's theorem, and likewise modulo q. By the Chinese remainder theorem it is then m modulo n. Computing d requires (p − 1)(q − 1), which requires the factors of n. The private key's owner can also decrypt faster by working modulo p and q separately and combining with the CRT, on numbers half the size. Running the system backwards gives **digital signatures**: only the holder of d can produce s with s^e ≡ hash(message), and anyone can check it.

::: math
\[ n = pq, \quad d \equiv e^{-1} \pmod{(p-1)(q-1)}, \qquad c = m^e \bmod n, \quad m = c^d \bmod n, \qquad m^{ed} \equiv m \pmod p \text{ and } \pmod q \]
In code: check on a toy key (n = 3,233) that decryption recovers every message 0 to 3,232, including those sharing a factor with n; generate a 1,024-bit key, encrypt and decrypt a sentence, decrypt again with the CRT; and sign and verify a message's SHA-256 hash.
:::

Predict before running: in the toy key n = 61 · 53, the 112 nonzero messages that are multiples of 61 or 53 share a factor with n. Do they decrypt correctly too?

```python type
def make_key(bits, rng, e=65537):
    def random_prime():
        while True:
            c = rng.getrandbits(bits // 2) | (1 << (bits // 2 - 1)) | 1
            if miller_rabin(c, first12 + [rng.randrange(2, c - 1) for _ in range(20)]) and math.gcd(e, c - 1) == 1:
                return c
    p_, q_ = random_prime(), random_prime()
    while q_ == p_:
        q_ = random_prime()
    d_ = pow(e, -1, (p_ - 1) * (q_ - 1))
    return {"n": p_ * q_, "e": e, "d": d_, "p": p_, "q": q_}

toy_p, toy_q, toy_e = 61, 53, 17
toy_n, toy_d = toy_p * toy_q, pow(17, -1, 60 * 52)
print(f"toy key: n = {toy_n}, e = {toy_e}, d = {toy_d}, e*d mod (60*52) = {toy_e * toy_d % (60 * 52)}")
print(f"every message 0..{toy_n - 1} decrypts correctly: {all(pow(pow(m, toy_e, toy_n), toy_d, toy_n) == m for m in range(toy_n))};"
      f" including the {sum(math.gcd(m, toy_n) > 1 for m in range(1, toy_n))} that share a factor with n")

rng4 = random.Random(1977)
key = make_key(1024, rng4)
n, e, d = key["n"], key["e"], key["d"]
print(f"\n1024-bit key: n has {len(str(n))} digits; e = {e}; d has {len(str(d))} digits")
message = "Meet at the old bridge at noon."
m = int.from_bytes(message.encode(), "big")
c = pow(m, e, n)
decrypted = pow(c, d, n)
print(f"message as a number: {m}")
print(f"ciphertext (first 60 digits): {str(c)[:60]}...")
print(f"decrypted: {decrypted.to_bytes((decrypted.bit_length() + 7) // 8, 'big').decode()!r}")

p_, q_ = key["p"], key["q"]
dp, dq, q_inv = d % (p_ - 1), d % (q_ - 1), pow(q_, -1, p_)
mp, mq = pow(c, dp, p_), pow(c, dq, q_)
m_crt = mq + q_ * ((mp - mq) * q_inv % p_)
print(f"CRT decryption with two {p_.bit_length()}-bit exponents on {p_.bit_length()}-bit numbers gives the same message: {m_crt == m}")

doc = b"I agree to pay 100 coins to the bearer."
h = int.from_bytes(hashlib.sha256(doc).digest(), "big")
signature = pow(h, d, n)
forged = b"I agree to pay 900 coins to the bearer."
print(f"\nsignature verifies on the original: {pow(signature, e, n) == h}")
print(f"same signature on the altered document verifies: {pow(signature, e, n) == int.from_bytes(hashlib.sha256(forged).digest(), 'big')}")
```

```output
toy key: n = 3233, e = 17, d = 2753, e*d mod (60*52) = 1
every message 0..3232 decrypts correctly: True; including the 112 that share a factor with n

1024-bit key: n has 308 digits; e = 65537; d has 308 digits
message as a number: 136747035553121294476149179886288621977495232282227156388375932456200531502
ciphertext (first 60 digits): 418587490597510096449956553526969111062633137647738850938146...
decrypted: 'Meet at the old bridge at noon.'
CRT decryption with two 512-bit exponents on 512-bit numbers gives the same message: True

signature verifies on the original: True
same signature on the altered document verifies: False
```

The toy key decrypts all 3,233 possible messages correctly, including the 112 that share a factor with n: the argument via the Chinese remainder theorem works modulo p and modulo q separately, and a message divisible by p is simply 0 modulo p on both sides. There are 52 multiples of 61 and 60 multiples of 53 between 1 and 3,232. The 1,024-bit key has a 308-digit modulus and a private exponent of similar size, and the sentence comes back exactly after encryption and decryption. The CRT version computes two powers with 512-bit exponents modulo 512-bit primes instead of one 1,024-bit power modulo n, about a quarter of the work, and gets the same answer. That is why real implementations store p and q with the private key. The signature checks out on the original document, and the same signature fails on a document altered by one character, since its hash is completely different. Real systems now use 2,048-bit or longer keys, and add random **padding** to messages before encrypting, for reasons the next section makes clear.

## 5. Breaking RSA used carelessly

RSA's mathematics is sound, but small implementation mistakes break it completely. **Shared primes**: if a faulty random generator gives two keys a common prime, gcd(n₁, n₂) reveals it instantly, and a 2012 survey of public keys on the internet found tens of thousands of keys broken this way. **Close primes**: if p and q are very near each other, n is close to a perfect square, and **Fermat's factorisation method**, which searches for n = a² − b² = (a − b)(a + b) starting from a = ⌈√n⌉, succeeds almost immediately. **No padding**: with a small exponent such as e = 3 and a short message, m³ may be smaller than n, so the "encryption" involves no reduction and an ordinary integer cube root recovers m. Textbook RSA is also **malleable**: multiplying a ciphertext by 2^e mod n produces a valid encryption of 2m, without knowing m. Random padding schemes such as OAEP are what prevent the last two.

::: math
\[ \gcd(n_1, n_2) = p \text{ if shared}, \qquad n = a^2 - b^2 = (a-b)(a+b), \qquad m^3 < n \Rightarrow m = \sqrt[3]{c}, \qquad c \cdot 2^e \equiv (2m)^e \]
In code: make 20 keys from a generator that sometimes reuses primes and break the vulnerable ones with pairwise gcds; factor a 1,024-bit modulus whose primes are close together with Fermat's method; recover an unpadded message encrypted with e = 3 by an integer cube root; and double a message without decrypting it.
:::

Predict before running: if p and q are consecutive primes of 512 bits each, how many steps does Fermat's method need to factor n?

```python type
rng5 = random.Random(2012)
def random_prime(bits):
    while True:
        c = rng5.getrandbits(bits) | (1 << (bits - 1)) | 1
        if miller_rabin(c, first12):
            return c
pool = [random_prime(256) for _ in range(30)]
moduli = []
for _ in range(20):
    a, b = rng5.sample(pool, 2)
    moduli.append(a * b)
broken = {}
for i, j in itertools.combinations(range(20), 2):
    g = math.gcd(moduli[i], moduli[j])
    if 1 < g < moduli[i]:
        broken[i] = (g, moduli[i] // g)
        broken[j] = (g, moduli[j] // g)
print(f"20 keys from a generator reusing a pool of 30 primes: {len(broken)} keys factored by pairwise gcd; factors check: {all(f1 * f2 == moduli[i] for i, (f1, f2) in broken.items())}")

def next_prime(x):
    x |= 1
    while not miller_rabin(x, first12):
        x += 2
    return x
p_close = next_prime(rng5.getrandbits(512) | (1 << 511))
q_close = next_prime(p_close + 2)
n_close = p_close * q_close
a, steps = math.isqrt(n_close), 0
if a * a < n_close:
    a += 1
while True:
    steps += 1
    b2 = a * a - n_close
    b = math.isqrt(b2)
    if b * b == b2:
        break
    a += 1
print(f"\nclose primes (gap {q_close - p_close}): Fermat's method factored a {n_close.bit_length()}-bit modulus in {steps} step(s): {(a - b) * (a + b) == n_close and a - b == p_close}")

def icbrt(x):
    lo, hi = 0, 1 << (x.bit_length() // 3 + 2)
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if mid ** 3 <= x:
            lo = mid
        else:
            hi = mid - 1
    return lo
key3 = make_key(1024, random.Random(3), e=3)
secret = int.from_bytes(b"PIN 4071", "big")
c3 = pow(secret, 3, key3["n"])
root = icbrt(c3)
print(f"\ne = 3, unpadded 8-byte message: c = m^3 exactly (no reduction): {c3 == secret ** 3}; cube root gives {root.to_bytes(8, 'big')!r}")

c = pow(m, e, n)
c_doubled = c * pow(2, e, n) % n
print(f"malleability: decrypting c * 2^e gives 2m: {pow(c_doubled, d, n) == 2 * m % n}")
```

```output
20 keys from a generator reusing a pool of 30 primes: 18 keys factored by pairwise gcd; factors check: True

close primes (gap 44): Fermat's method factored a 1024-bit modulus in 1 step(s): True

e = 3, unpadded 8-byte message: c = m^3 exactly (no reduction): True; cube root gives b'PIN 4071'
malleability: decrypting c * 2^e gives 2m: True
```

The faulty generator drew 40 primes from a pool of 30, so some keys share a prime, and pairwise gcds, a few hundred cheap Euclidean algorithms, factor 18 of the 20 moduli with no factoring algorithm at all. Each broken key is then as good as public. With consecutive primes, Fermat's method factors a 1,024-bit modulus in a single step: when p and q differ by only 44, as here, ⌈√n⌉ is already (p + q)/2, and b = (q − p)/2. Key generators therefore choose p and q independently, which makes them differ in their leading digits. The unpadded 8-byte message encrypted with e = 3 has a cube of only 192 bits, far below the 1,024-bit modulus, so no reduction ever happened and an integer cube root reads the PIN straight off. Finally, an attacker who multiplies a ciphertext by 2^e gets a valid encryption of 2m, which matters whenever the message is an amount of money. None of these attacks factors a properly made key. Each exploits a shortcut, and that is the general lesson of applied cryptography.

## Reference: fast exponentiation, Fermat and RSA

- Repeated squaring: a^e mod m in at most 2 log₂ e multiplications; also matrix powers (Fibonacci).
- Fermat: a^{p−1} ≡ 1 (mod p); Euler: a^{φ(n)} ≡ 1 (mod n); orders divide φ(n); primitive roots have order p − 1.
- Fermat test is fooled by Carmichael numbers (561, 1105, 1729, …); Miller–Rabin errs with probability ≤ 4⁻ᵏ for k random bases.
- RSA: n = pq, d = e⁻¹ mod (p − 1)(q − 1), c = m^e, m = c^d; CRT decryption is about four times faster; signatures run it backwards.
- Breaks: shared primes (gcd), close primes (Fermat factoring), small e without padding (cube root), malleability.

As a transfer task, make your own toy RSA key from two primes between 100 and 1,000 using only a pen, a calculator and the extended Euclidean algorithm, encrypt your age, decrypt it with repeated squaring, then factor a friend's toy modulus by trial division to see why real keys need hundreds of digits. The next lesson turns from secrecy to information itself: entropy.
