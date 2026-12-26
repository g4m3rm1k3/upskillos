# Modular arithmetic

A clock does arithmetic that forgets: 9 o'clock plus 5 hours is 2 o'clock, because only the remainder after dividing by 12 matters. Fix a **modulus** m and call two integers **congruent modulo m**, written a ≡ b (mod m), when m divides a − b, so they leave the same remainder. Congruence is an equivalence relation that respects addition and multiplication, so remainders can be added and multiplied as if they were numbers, with everything above m thrown away as you go. That one idea runs through check digits on barcodes and bank cards, hash tables, string search, random number generators and cryptography. It also proves that some equations have no solutions, by showing they fail for remainders.

This lesson builds divisibility tests and check digits from powers of 10 mod m; shows that sequences of remainders must repeat, with Fibonacci numbers and a times-table picture; uses remainders to spread keys over a hash table and to search text with rolling hashes; examines linear congruential random number generators, good and notoriously bad; and proves that some numbers can never be sums of two or three squares, or of three cubes.

Prerequisites: [divisibility, primes and the Euclidean algorithm](#/notebook-lab?lesson=math-divisibility-and-gcd) and [relations and equivalence classes](#/notebook-lab?lesson=math-relations). Run the demos in order: the first one imports the libraries the rest use.

## 1. Divisibility tests and check digits

If a ≡ a′ and b ≡ b′ (mod m), then a + b ≡ a′ + b′ and ab ≡ a′b′, so any remainder can be replaced by a smaller one in the middle of a calculation. A number written in decimal is Σ dₖ 10ᵏ, so its remainder mod m is Σ dₖ (10ᵏ mod m). Since 10 ≡ 1 (mod 9), every power of 10 is 1 and the remainder mod 9 is the remainder of the digit sum. Since 10 ≡ −1 (mod 11), the powers alternate, giving the alternating digit-sum test for 11. Mod 7 the powers of 10 cycle through 1, 3, 2, 6, 4, 5. The same weighted sums protect identification numbers. ISBN-10 chooses its last digit so that Σ (10 − i) dᵢ ≡ 0 (mod 11). Barcodes use weights 1 and 3 mod 10. Bank cards use the **Luhn** algorithm, which doubles every second digit. A check digit should catch the commonest mistakes: one wrong digit, and two neighbouring digits swapped.

::: math
\[ n = \sum_k d_k 10^k \;\Rightarrow\; n \equiv \sum_k d_k\, (10^k \bmod m) \pmod m, \qquad \text{ISBN-10: } \sum_{i=1}^{10} (11 - i)\, d_i \equiv 0 \pmod{11} \]
In code: compute remainders of 40-digit numbers from their digits and the cycle of powers of 10, for m = 7, 9, 11 and 13; then make every single-digit error and every swap of neighbouring digits in 2,000 random numbers and count what ISBN-10, the barcode scheme and Luhn detect.
:::

Predict before running: which of the three schemes catches every swap of two neighbouring digits?

```python type
import itertools
import math
import random
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from collections import Counter

def remainder_from_digits(n, m):
    digits = [int(ch) for ch in str(n)[::-1]]
    weights = [pow(10, k, m) for k in range(len(digits))]
    return sum(d * w for d, w in zip(digits, weights)) % m

rng = random.Random(1)
for m in (7, 9, 11, 13):
    nums = [rng.randrange(10 ** 39, 10 ** 40) for _ in range(500)]
    print(f"mod {m:2d}: powers of 10 cycle {[pow(10, k, m) for k in range(7)]}...;  digit method = n % m for 500 forty-digit numbers: {all(remainder_from_digits(n, m) == n % m for n in nums)}")

def isbn10_ok(d):
    return sum((10 - i) * x for i, x in enumerate(d)) % 11 == 0
def isbn10_complete(body):
    for c in range(11):
        if isbn10_ok(body + [c]):
            return body + [c]
def ean_ok(d):
    return sum(x * (1 if i % 2 == 0 else 3) for i, x in enumerate(d)) % 10 == 0
def ean_complete(body):
    return body + [(-sum(x * (1 if i % 2 == 0 else 3) for i, x in enumerate(body))) % 10]
def luhn_ok(d):
    total = 0
    for i, x in enumerate(reversed(d)):
        if i % 2 == 1:
            x = 2 * x - 9 if x > 4 else 2 * x
        total += x
    return total % 10 == 0
def luhn_complete(body):
    return next(body + [c] for c in range(10) if luhn_ok(body + [c]))

rows = []
for name, complete, ok, length in (("ISBN-10 (mod 11)", isbn10_complete, isbn10_ok, 9), ("barcode weights 1,3 (mod 10)", ean_complete, ean_ok, 12), ("Luhn (mod 10)", luhn_complete, luhn_ok, 15)):
    single = swap = single_total = swap_total = 0
    missed_swaps = Counter()
    for _ in range(2000):
        code = complete([rng.randrange(10) for _ in range(length)])
        for i in range(len(code)):
            for v in range(10):
                if v != code[i] and code[i] < 10:
                    bad = code.copy(); bad[i] = v
                    single_total += 1; single += not ok(bad)
        for i in range(len(code) - 1):
            if code[i] != code[i + 1]:
                bad = code.copy(); bad[i], bad[i + 1] = bad[i + 1], bad[i]
                swap_total += 1
                if ok(bad):
                    missed_swaps[tuple(sorted((code[i], code[i + 1])))] += 1
                else:
                    swap += 1
    rows.append({"scheme": name, "single errors caught": f"{single / single_total:.2%}", "swaps caught": f"{swap / swap_total:.2%}",
                 "swaps missed (pairs)": ", ".join(f"{a}{b}" for a, b in sorted(missed_swaps)[:6]) or "none"})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
mod  7: powers of 10 cycle [1, 3, 2, 6, 4, 5, 1]...;  digit method = n % m for 500 forty-digit numbers: True
mod  9: powers of 10 cycle [1, 1, 1, 1, 1, 1, 1]...;  digit method = n % m for 500 forty-digit numbers: True
mod 11: powers of 10 cycle [1, 10, 1, 10, 1, 10, 1]...;  digit method = n % m for 500 forty-digit numbers: True
mod 13: powers of 10 cycle [1, 10, 9, 12, 3, 4, 1]...;  digit method = n % m for 500 forty-digit numbers: True
                      scheme single errors caught swaps caught swaps missed (pairs)
            ISBN-10 (mod 11)              100.00%      100.00%                 none
barcode weights 1,3 (mod 10)              100.00%       88.83%   05, 16, 27, 38, 49
               Luhn (mod 10)              100.00%       97.83%                   09
```

The digit method gives the same remainder as Python's `%` for every forty-digit number, using only the cycle of powers of 10: all 1s for 9, alternating 1 and 10 (that is, −1) for 11, and cycles of length 6 for 7 and 13. All three check-digit schemes catch every single wrong digit. They differ on swaps. ISBN-10 catches every swap of neighbouring digits, because swapping digits a and b in neighbouring positions changes the weighted sum by a − b times a difference of weights of 1, and 11 is prime, so a nonzero a − b can never be a multiple of it. The barcode scheme misses swaps of digits that differ by 5, such as 0 and 5 or 2 and 7, since 3 − 1 = 2 and 2 × 5 ≡ 0 (mod 10). Luhn catches every swap except 0 and 9, which both contribute 9 whether doubled or not. The price ISBN-10 pays for working mod 11 is an eleventh check value, written X.

::: challenge The Luhn check [easy]
Write `luhn_valid(number)` for a string of digits, returning True when it passes the Luhn check: starting from the rightmost digit, double every second digit (subtracting 9 from any result above 9), add all the digits, and test whether the total is a multiple of 10.
```python starter
def luhn_valid(number):
    return sum(int(ch) for ch in number) % 10 == 0
```
```python solution
def luhn_valid(number):
    total = 0
    for i, ch in enumerate(reversed(number)):
        d = int(ch)
        if i % 2 == 1:
            d = d * 2 - 9 if d > 4 else d * 2
        total += d
    return total % 10 == 0
```
```python test
assert luhn_valid("79927398713"), "The standard Luhn example."
assert not luhn_valid("79927398710"), "Wrong check digit."
assert luhn_valid("4539578763621486") and not luhn_valid("4539578763621487"), "A 16-digit example."
assert luhn_valid("0") and luhn_valid("18"), "1 doubled is 2, plus 8 is 10."
assert not luhn_valid("81"), "8 doubled is 16, so 7, plus 1 is 8."
"SUCCESS: You implemented the Luhn check."
```
Hint: walk the digits from the right with `enumerate(reversed(number))` and double those at odd positions.
:::

## 2. Remainders repeat

A sequence in which each term depends only on the previous few, computed mod m, has only finitely many possible states, so by the pigeonhole principle it must eventually repeat a state, and from then on it cycles. The Fibonacci numbers mod m depend on the previous two terms, so there are at most m² states, and since the step can be run backwards, the sequence returns all the way to its start, (0, 1). Its period is the **Pisano period**: the last digits of Fibonacci numbers repeat every 60 terms. Multiplication mod m can also be seen geometrically. Place m points around a circle and join each point k to 2k mod m: the lines outline a **cardioid**, and joining k to 3k mod m gives a nephroid. The remainders are the whole picture.

::: math
\[ F_{n+1} = F_n + F_{n-1} \pmod m \;\Rightarrow\; \text{periodic, period } \pi(m) \le m^2, \qquad \pi(10) = 60 \]
In code: compute the Pisano period for every m up to 100 and for 10, 100 and 1,000; check that the last digit of F(1,000,000) matches F(1,000,000 mod 60); and draw the times-2 and times-3 tables on a circle of 200 points.
:::

Predict before running: the last two digits of Fibonacci numbers also repeat. After how many terms?

```python type
def pisano(m):
    a, b, n = 0, 1, 0
    while True:
        a, b, n = b, (a + b) % m, n + 1
        if (a, b) == (0, 1):
            return n

periods = {m: pisano(m) for m in range(2, 101)}
print("Pisano periods for m = 2..20:", {m: periods[m] for m in range(2, 21)})
print(f"pi(10) = {pisano(10)}, pi(100) = {pisano(100)}, pi(1000) = {pisano(1000)};  largest pi(m)/m for m <= 100: {max(p / m for m, p in periods.items()):.0f} at m = {max(periods, key=lambda m: periods[m] / m)}")
print(f"periods never exceed 6m: {all(p <= 6 * m for m, p in periods.items())}")

def fib_mod(n, m):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, (a + b) % m
    return a
print(f"last digit of F(1,000,000) by stepping a million times: {fib_mod(10 ** 6, 10)};  F(1,000,000 mod 60) = F({10 ** 6 % 60}) has last digit {fib_mod(10 ** 6 % 60, 10)}")
print(f"last two digits of F(10^18): F({10 ** 18 % 300}) mod 100 = {fib_mod(10 ** 18 % 300, 100)}")

fig, axes = plt.subplots(1, 2, figsize=(9, 4.5))
M = 200
ang = 2 * np.pi * np.arange(M) / M
for ax, mult in zip(axes, (2, 3)):
    for k in range(M):
        j = (mult * k) % M
        ax.plot([np.cos(ang[k]), np.cos(ang[j])], [np.sin(ang[k]), np.sin(ang[j])], color="tab:blue", lw=0.3)
    ax.set_title(f"k joined to {mult}k mod {M}"); ax.set_aspect("equal"); ax.axis("off")
plt.tight_layout(); plt.show()
```

```output
Pisano periods for m = 2..20: {2: 3, 3: 8, 4: 6, 5: 20, 6: 24, 7: 16, 8: 12, 9: 24, 10: 60, 11: 10, 12: 24, 13: 28, 14: 48, 15: 40, 16: 24, 17: 36, 18: 24, 19: 18, 20: 60}
pi(10) = 60, pi(100) = 300, pi(1000) = 1500;  largest pi(m)/m for m <= 100: 6 at m = 10
periods never exceed 6m: True
last digit of F(1,000,000) by stepping a million times: 5;  F(1,000,000 mod 60) = F(40) has last digit 5
last two digits of F(10^18): F(100) mod 100 = 75
```

The last two digits of Fibonacci numbers repeat every 300 terms, and the last three every 1,500, while the last digit alone repeats every 60. No period up to m = 100 exceeds 6m, far below the m² that pigeonhole allows, and the largest ratio, exactly 6, first occurs at m = 10 (and again at 50, since π(50) = 300). The period turns a huge calculation into a small one: the last digit of the millionth Fibonacci number, found by stepping a million times, equals the last digit of F(40), because 1,000,000 leaves remainder 40 on division by 60. The same trick gives the last two digits of F(10¹⁸) without computing a number with 2 × 10¹⁷ digits. On the circle, the times-2 lines wrap into a cardioid and the times-3 lines into a nephroid, because each line joins an angle θ to 2θ or 3θ, and the curves are the envelopes of those families of chords.

## 3. Hashing with remainders

A **hash table** stores items in m buckets, putting key k in bucket h(k) = k mod m. Lookups are fast when the keys spread evenly, but remainders keep any pattern the keys share with m. Memory addresses are usually multiples of 8 or 16, and modulo a power of 2 they crowd into a fraction of the buckets, while a prime modulus with no factor in common with the pattern spreads them out. Remainders also make text search fast. The **Rabin–Karp** algorithm treats each window of the text as a number in base B and compares its remainder mod p with the pattern's. Sliding the window one character costs a constant amount of work: remove the leading character's contribution, multiply by B and add the new one, all mod p. Equal hashes are only candidates, since different strings can share a remainder, so each is checked directly. A large prime p makes these **spurious hits** rare.

::: math
\[ h(s_i \dots s_{i+L-1}) = \sum_{j=0}^{L-1} s_{i+j} B^{L-1-j} \bmod p, \qquad h_{i+1} = \left( (h_i - s_i B^{L-1}) B + s_{i+L} \right) \bmod p \]
In code: hash 10,000 keys that are multiples of 8 into 64 and into 61 buckets and compare the bucket loads; then search a random DNA string of 200,000 letters for a 12-letter pattern with rolling hashes mod 101 and mod 2⁶¹ − 1, counting true matches and spurious hits.
:::

Predict before running: keys that are all multiples of 8, hashed mod 64, can land in how many of the 64 buckets?

```python type
rng3 = random.Random(3)
keys = [8 * rng3.randrange(10 ** 9) for _ in range(10000)]
for m in (64, 61):
    loads = Counter(k % m for k in keys)
    print(f"mod {m}: {len(loads)} of {m} buckets used, largest bucket {max(loads.values())}, ideal {len(keys) / m:.0f}")

def rabin_karp(text, pattern, p, B=4):
    code = {"A": 0, "C": 1, "G": 2, "T": 3}
    L = len(pattern)
    if L > len(text):
        return [], 0
    top = pow(B, L - 1, p)
    target = h = 0
    for ch_p, ch_t in zip(pattern, text):
        target = (target * B + code[ch_p]) % p
        h = (h * B + code[ch_t]) % p
    found, spurious = [], 0
    for i in range(len(text) - L + 1):
        if h == target:
            if text[i:i + L] == pattern:
                found.append(i)
            else:
                spurious += 1
        if i + L < len(text):
            h = ((h - code[text[i]] * top) * B + code[text[i + L]]) % p
    return found, spurious

text = "".join(rng3.choice("ACGT") for _ in range(200_000))
pattern = text[123_456:123_468]
text = text[:50_000] + pattern + text[50_012:150_000] + pattern + text[150_012:]
truth = [i for i in range(len(text) - 11) if text.startswith(pattern, i)]
for p in (101, 2 ** 61 - 1):
    found, spurious = rabin_karp(text, pattern, p)
    print(f"Rabin-Karp mod {p}: found {found} (true positions {truth}), spurious hits {spurious:,}")
print(f"expected spurious hits mod 101: about {(len(text) - 12) / 101:,.0f}")
```

```output
mod 64: 8 of 64 buckets used, largest bucket 1322, ideal 156
mod 61: 61 of 61 buckets used, largest bucket 189, ideal 164
Rabin-Karp mod 101: found [50000, 123456, 150000] (true positions [50000, 123456, 150000]), spurious hits 2,025
Rabin-Karp mod 2305843009213693951: found [50000, 123456, 150000] (true positions [50000, 123456, 150000]), spurious hits 0
expected spurious hits mod 101: about 1,980
```

Every key that is a multiple of 8 has a remainder mod 64 that is also a multiple of 8, so only 8 of the 64 buckets receive anything and each holds about eight times its share, up to 1,322 keys against an ideal of 156. Modulo the prime 61, which shares no factor with 8, all 61 buckets are used and the largest holds 189, close to the ideal of 164. Programming languages' hash tables either use prime sizes or scramble keys before reducing them for exactly this reason. Rabin–Karp finds every occurrence of the pattern, the planted ones and any natural ones, with both moduli. Modulo 101, about one window in 101 shares the pattern's remainder by chance, so the algorithm stops to compare 2,025 times for nothing, close to the expected 1,980. Modulo the large prime 2⁶¹ − 1 there are no spurious hits at all. Rolling hashes of this kind are used for plagiarism detection, file synchronisation (rsync) and finding duplicated data.

::: challenge Rolling-hash search [medium]
Write `find_all(text, pattern, p=1_000_000_007, B=256)` returning the list of every index where `pattern` occurs in `text`, using a rolling hash: compute the hash of the pattern and of the first window with `ord` values in base B mod p, slide the window one character at a time in constant work, and confirm each hash match by comparing the strings.
```python starter
def find_all(text, pattern, p=1_000_000_007, B=256):
    i = text.find(pattern)
    return [i] if i >= 0 else []
```
```python solution
def find_all(text, pattern, p=1_000_000_007, B=256):
    L = len(pattern)
    if L == 0 or L > len(text):
        return []
    top = pow(B, L - 1, p)
    target = h = 0
    for a, b in zip(pattern, text):
        target = (target * B + ord(a)) % p
        h = (h * B + ord(b)) % p
    found = []
    for i in range(len(text) - L + 1):
        if h == target and text[i:i + L] == pattern:
            found.append(i)
        if i + L < len(text):
            h = ((h - ord(text[i]) * top) * B + ord(text[i + L])) % p
    return found
```
```python test
assert find_all("abracadabra", "abra") == [0, 7], "Two occurrences."
assert find_all("aaaa", "aa") == [0, 1, 2], "Overlapping occurrences."
assert find_all("abc", "abcd") == [] and find_all("abc", "x") == [], "No match."
assert find_all("ab" * 50, "ba", p=7) == list(range(1, 99, 2)), "A tiny modulus must still give exact answers."
"SUCCESS: You searched text with a rolling hash."
```
Hint: precompute `top = pow(B, L - 1, p)`, and update with `h = ((h - ord(text[i]) * top) * B + ord(text[i + L])) % p`.
:::

## 4. Random numbers from remainders

Computers usually make "random" numbers deterministically. The oldest method is the **linear congruential generator** (LCG): xₖ₊₁ = (a xₖ + c) mod m, scaled to [0, 1) by dividing by m. Since each value depends only on the previous one, the sequence cycles with period at most m. The **Hull–Dobell theorem** says the period is the full m exactly when c and m share no factor, a − 1 is divisible by every prime factor of m, and a − 1 is divisible by 4 if m is. A long period is not enough. IBM's **RANDU** generator, xₖ₊₁ = 65539 xₖ mod 2³¹, was widely used in the 1960s and 1970s. Because 65539 = 2¹⁶ + 3, squaring gives 65539² ≡ 6 · 65539 − 9 (mod 2³¹), so every three consecutive values satisfy xₖ₊₂ = 6xₖ₊₁ − 9xₖ (mod 2³¹). Points made of three consecutive values then lie on just 15 parallel planes in the unit cube, a disaster for any simulation in three dimensions.

::: math
\[ x_{k+1} = (a x_k + c) \bmod m, \qquad \text{RANDU: } 65539^2 \equiv 6 \cdot 65539 - 9 \pmod{2^{31}} \;\Rightarrow\; 9x_k - 6x_{k+1} + x_{k+2} \equiv 0 \]
In code: compute the period of every LCG with m = 64 and check the Hull–Dobell conditions against them; then generate 30,000 RANDU triples, compute 9u − 6v + w for each, count its distinct values, and plot the triples viewed along the direction (9, −6, 1) next to triples from Python's own generator.
:::

Predict before running: of the 4,096 choices of a and c with m = 64, how many give the full period of 64?

```python type
def period(a, c, m, x0=1):
    seen, x, k = {}, x0, 0
    while x not in seen:
        seen[x] = k
        x, k = (a * x + c) % m, k + 1
    return k - seen[x]

m = 64
full = {(a, c) for a in range(m) for c in range(m) if period(a, c, m) == m}
hull_dobell = {(a, c) for a in range(m) for c in range(m) if c % 2 == 1 and (a - 1) % 4 == 0}
print(f"m = 64: {len(full)} of {m * m} (a, c) pairs give the full period; Hull-Dobell predicts {len(hull_dobell)}; same set: {full == hull_dobell}")
print("periods for a = 5 and c = 0, 1, 2, 3:", [period(5, c, 64) for c in range(4)], "  a = 3, c = 1:", period(3, 1, 64))

def randu(n, seed=1):
    out, x = [], seed
    for _ in range(n + 2):
        x = (65539 * x) % 2 ** 31
        out.append(x)
    return np.array(out, dtype=np.float64) / 2 ** 31
print(f"\n65539^2 mod 2^31 = {65539 ** 2 % 2 ** 31};  (6 * 65539 - 9) mod 2^31 = {(6 * 65539 - 9) % 2 ** 31}")
u = randu(30000)
U = np.stack([u[:-2], u[1:-1], u[2:]], axis=1)
combo = 9 * U[:, 0] - 6 * U[:, 1] + U[:, 2]
print(f"RANDU: 9u - 6v + w takes {len(np.unique(np.round(combo, 6)))} distinct values: {sorted({int(v) for v in np.round(combo)})}")
rng4 = np.random.default_rng(0)
V = rng4.random((30000, 3))
print(f"NumPy generator: 9u - 6v + w takes {len(np.unique(np.round(9 * V[:, 0] - 6 * V[:, 1] + V[:, 2], 6)))} distinct values (rounded to 6 places)")

n_vec = np.array([9, -6, 1]) / np.sqrt(118)
e1 = np.cross(n_vec, [0, 0, 1]); e1 /= np.linalg.norm(e1)
e2 = np.cross(n_vec, e1)
fig, axes = plt.subplots(1, 2, figsize=(9, 4))
for ax, pts, title in ((axes[0], U, "RANDU triples, seen edge-on"), (axes[1], V, "NumPy triples, same view")):
    ax.scatter(pts @ n_vec, pts @ e1, s=0.3, color="tab:blue")
    ax.set_title(title); ax.set_xlabel("distance along (9, -6, 1)"); ax.set_ylabel("across")
plt.tight_layout(); plt.show()
```

```output
m = 64: 512 of 4096 (a, c) pairs give the full period; Hull-Dobell predicts 512; same set: True
periods for a = 5 and c = 0, 1, 2, 3: [16, 64, 32, 64]   a = 3, c = 1: 32

65539^2 mod 2^31 = 393225;  (6 * 65539 - 9) mod 2^31 = 393225
RANDU: 9u - 6v + w takes 15 distinct values: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
NumPy generator: 9u - 6v + w takes 29963 distinct values (rounded to 6 places)
```

Exactly the 512 pairs that Hull–Dobell predicts give the full period of 64, 32 odd values of c times 16 values of a: c must be odd, and a must be 1 more than a multiple of 4. Break either condition and the period collapses: a = 5 gives 16 with c = 0, 64 with odd c, and 32 with c = 2, and a = 3 gives only 32 even with c = 1. RANDU fails more subtly. Its multiplier squared is congruent to 6 · 65539 − 9, as the arithmetic confirms, so the combination 9u − 6v + w of three consecutive outputs is always a whole number, and it takes only 15 values, from −5 to 9. Every triple lies on one of 15 planes. Seen edge-on, along the direction (9, −6, 1), the RANDU points collapse into 15 thin stripes, while triples from NumPy's generator fill the same view evenly. Results from years of simulations using RANDU had to be re-examined. Modern generators such as the Mersenne Twister and PCG still use modular arithmetic, but with structure designed to pass such tests.

## 5. Proving impossibility with remainders

If an equation has a solution in integers, it has a solution modulo every m. So finding one modulus where it has none proves that it has none at all. Every square is 0 or 1 mod 4, so a sum of two squares is 0, 1 or 2 mod 4 and never 3: no number of the form 4k + 3 is a sum of two squares. Squares mod 8 are 0, 1 and 4, so a sum of three squares is never 7 mod 8. **Legendre's three-square theorem** says the numbers of the form 4ᵃ(8b + 7) are the only exceptions, and **Lagrange's four-square theorem** says every number is a sum of four squares. Cubes mod 9 are only 0, 1 and 8, so a sum of three cubes is never 4 or 5 mod 9. Whether every other number is a sum of three integer cubes, negatives allowed, is open. The last case below 100, the number 42, was solved only in 2019, after a large distributed computer search.

::: math
\[ x^2 \bmod 4 \in \{0, 1\}, \quad x^2 \bmod 8 \in \{0, 1, 4\}, \quad x^3 \bmod 9 \in \{0, 1, 8\} \;\Rightarrow\; a^2 + b^2 \not\equiv 3 \ (4), \quad a^2 + b^2 + c^2 \not\equiv 7 \ (8), \quad a^3 + b^3 + c^3 \not\equiv 4, 5 \ (9) \]
In code: list squares mod 4 and 8 and cubes mod 9; find all sums of two, three and four squares up to 10,000 and compare the exceptions with the modular predictions and with Legendre's form; and check the 2019 solution for 42 exactly.
:::

Predict before running: the mod 4 argument rules out 4k + 3. Does it explain every number up to 10,000 that is not a sum of two squares?

```python type
print("squares mod 4:", sorted({x * x % 4 for x in range(4)}), "  squares mod 8:", sorted({x * x % 8 for x in range(8)}), "  cubes mod 9:", sorted({x ** 3 % 9 for x in range(9)}))
N5 = 10_000
sq = np.arange(0, 101) ** 2
two = {int(v) for v in (sq[:, None] + sq[None, :]).ravel() if v <= N5}
three = {int(v) for v in (sq[:, None, None] + sq[None, :, None] + sq[None, None, :]).ravel() if v <= N5}
four = {a + b for a in two for b in two if a + b <= N5}
not_two = [n for n in range(1, N5 + 1) if n not in two]
not_three = [n for n in range(1, N5 + 1) if n not in three]

def legendre_form(n):
    while n % 4 == 0:
        n //= 4
    return n % 8 == 7

def two_square_rule(n):
    p, m = 2, n
    while p * p <= m:
        e = 0
        while m % p == 0:
            m //= p; e += 1
        if p % 4 == 3 and e % 2 == 1:
            return False
        p += 1
    return not (m > 1 and m % 4 == 3)

print(f"\nup to {N5:,}: {len(not_two):,} numbers are not sums of two squares; {sum(n % 4 == 3 for n in not_two):,} of them are 3 mod 4; first others: {[n for n in not_two if n % 4 != 3][:8]}")
print(f"Fermat's rule (every prime 3 mod 4 appears to an even power) matches exactly: {all((n in two) == two_square_rule(n) for n in range(1, N5 + 1))}")
print(f"{len(not_three)} numbers are not sums of three squares; all of the form 4^a(8b+7): {all(legendre_form(n) for n in not_three)}; and every such number is excluded: {all(n in not_three for n in range(1, N5 + 1) if legendre_form(n))}")
print(f"every number up to {N5:,} is a sum of four squares: {len(four & set(range(1, N5 + 1))) == N5}")

x, y, z = -80538738812075974, 80435758145817515, 12602123297335631
print(f"\n({x})^3 + {y}^3 + {z}^3 = {x ** 3 + y ** 3 + z ** 3}")
print("numbers below 50 ruled out by the mod 9 argument:", [n for n in range(1, 50) if n % 9 in (4, 5)])
```

```output
squares mod 4: [0, 1]   squares mod 8: [0, 1, 4]   cubes mod 9: [0, 1, 8]

up to 10,000: 7,251 numbers are not sums of two squares; 2,500 of them are 3 mod 4; first others: [6, 12, 14, 21, 22, 24, 28, 30]
Fermat's rule (every prime 3 mod 4 appears to an even power) matches exactly: True
1665 numbers are not sums of three squares; all of the form 4^a(8b+7): True; and every such number is excluded: True
every number up to 10,000 is a sum of four squares: True

(-80538738812075974)^3 + 80435758145817515^3 + 12602123297335631^3 = 42
numbers below 50 ruled out by the mod 9 argument: [4, 5, 13, 14, 22, 23, 31, 32, 40, 41, 49]
```

Squares can only be 0 or 1 mod 4, and 0, 1 or 4 mod 8, and cubes only 0, 1 or 8 mod 9, so the three obstructions follow by adding remainders. Up to 10,000, 7,251 numbers are not sums of two squares. The mod 4 argument accounts for 2,500 of them, the numbers of the form 4k + 3, but not the other 4,751: 6, 12, 14, 21, 22 and many more also fail. These are explained by **Fermat's two-square rule**, checked here for every number: a number is a sum of two squares exactly when each prime of the form 4k + 3 appears in it an even number of times. 21 = 3 · 7 has two such primes each appearing once, and 6 = 2 · 3 has a single 3. The mod 4 argument is a necessary condition, and the full answer needs the primes. For three squares, the mod 8 argument and its multiples by powers of 4 are the whole story: every one of the 1,665 exceptions up to 10,000 has the form 4ᵃ(8b + 7), and every number of that form is an exception, as Legendre proved. Every number is a sum of four squares. Python's exact integers confirm the 2019 solution: three cubes of 17-digit numbers, two of them over 5 × 10⁵⁰ in size, cancel to leave exactly 42. The mod 9 argument instantly rules out 4, 5, 13, 14, 22, 23 and the rest. No modulus rules out 42, and that is why a computer search was worth running at all.

## Reference: modular arithmetic

- a ≡ b (mod m) means m | a − b; congruence respects + and ×, so reduce at every step.
- Divisibility tests use 10ᵏ mod m; check digits: ISBN-10 (mod 11) catches all single errors and neighbour swaps; weights 1,3 mod 10 miss swaps differing by 5; Luhn misses 09 ↔ 90.
- Sequences mod m with finitely many states are eventually periodic; the Fibonacci last digit has period 60 (Pisano).
- Hashing: k mod m keeps patterns shared with m; prime moduli spread them. Rabin–Karp slides a hash in constant time per step.
- LCGs: full period iff Hull–Dobell; RANDU's triples lie on 15 planes.
- No solution mod m ⇒ no integer solution: 4k + 3 is not a sum of two squares, 4ᵃ(8b + 7) not of three, 9k ± 4 not of three cubes.

As a transfer task, take the check digit on a book, a barcode or a train ticket you own, work out which scheme it uses and verify it by hand, then find a single-digit change or a neighbour swap that the scheme would miss, or explain why none exists. The next lesson asks when division is possible mod m: modular inverses and the Chinese remainder theorem.
