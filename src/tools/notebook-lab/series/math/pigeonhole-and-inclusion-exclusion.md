# Pigeonhole and inclusion–exclusion

Two counting principles do a surprising amount of work. The **pigeonhole principle** says that if more than m objects go into m boxes, some box gets at least two. It sounds too obvious to be useful, yet it proves that no compression program can shrink every file, that some pair of numbers in any large enough set must divide one another, and that every long sequence hides a long increasing or decreasing run. It proves existence without saying where. **Inclusion–exclusion** counts the members of a union of overlapping sets: add the sizes, subtract the overlaps of pairs, add back the overlaps of triples, and so on. It turns hard counts ("how many have none of these properties?") into easy ones ("how many have all of these?").

This lesson uses pigeonhole to show why lossless compression must sometimes make files bigger, and checks it with a real compressor; proves two clever pigeonhole facts and tests them exhaustively; counts integers divisible by at least one of several primes and derives Euler's totient; finds the famous 1/e in the hat-check problem; and counts onto functions to answer the coupon collector's question.

Prerequisites: [sets and set operations](#/notebook-lab?lesson=math-sets), [functions as mappings](#/notebook-lab?lesson=math-functions-as-mappings) and [mathematical induction](#/notebook-lab?lesson=math-induction). Run the demos in order: the first one imports the libraries the rest use.

## 1. Pigeonhole and compression

In its general form, if n objects go into m boxes, some box holds at least ⌈n/m⌉ of them, since if every box held fewer the total would be less than n. Pigeonhole is the reason a function from a bigger finite set to a smaller one cannot be injective, the birthday problem's limiting case. Its most practical consequence concerns compression. A lossless compressor must map different inputs to different outputs, or decompression could not tell them apart. There are 2ⁿ files of n bits, but only 2ⁿ − 1 files shorter than n bits (all lengths from 0 to n − 1 together). So no compressor can shrink every n-bit file. If it shrinks some, it must lengthen others. Compressors work in practice because real files are far from random, and random data, which has nothing to exploit, typically gets slightly bigger.

::: math
\[ n \text{ objects in } m \text{ boxes} \Rightarrow \text{some box has} \ge \left\lceil \frac{n}{m} \right\rceil, \qquad \sum_{k=0}^{n-1} 2^k = 2^n - 1 < 2^n \]
In code: compress 1,000 random byte strings and 1,000 English-like strings with zlib and count how many get longer; then check the counting argument directly: for every bit string up to length 12, count how many are shorter.
:::

Predict before running: what fraction of the random 1,000-byte strings will zlib make longer?

```python type
import itertools
import math
import random
import zlib
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)
random_data = [rng.integers(0, 256, 1000, dtype=np.uint8).tobytes() for _ in range(1000)]
words = "the of and to in is that it was for on are as with his they at be this from have or by one had not but what all".split()
text_data = [" ".join(random.Random(i).choice(words) for _ in range(200)).encode() for i in range(1000)]
for name, data in (("random bytes", random_data), ("English-like text", text_data)):
    ratios = np.array([len(zlib.compress(d, 9)) / len(d) for d in data])
    print(f"{name:18s}: mean size after compression {ratios.mean():.3f} of original; made longer: {np.mean(ratios > 1):.1%}")

print("\nbit strings of length n versus all strictly shorter strings:")
for n in (1, 4, 8, 12):
    shorter = sum(2**k for k in range(n))
    print(f"  n = {n:2d}: {2**n:5d} strings, {shorter:5d} shorter ones -> at least {2**n - shorter} must not shrink")
print(f"\n367 people, 366 possible birthdays: some birthday is shared by at least {math.ceil(367 / 366)}")
print(f"9,000,000 people, 150,001 possible hair counts (0 to 150,000): at least {math.ceil(9_000_000 / 150_001)} people share a count")
```

```output
random bytes      : mean size after compression 1.011 of original; made longer: 100.0%
English-like text : mean size after compression 0.025 of original; made longer: 0.0%

bit strings of length n versus all strictly shorter strings:
  n =  1:     2 strings,     1 shorter ones -> at least 1 must not shrink
  n =  4:    16 strings,    15 shorter ones -> at least 1 must not shrink
  n =  8:   256 strings,   255 shorter ones -> at least 1 must not shrink
  n = 12:  4096 strings,  4095 shorter ones -> at least 1 must not shrink

367 people, 366 possible birthdays: some birthday is shared by at least 2
9,000,000 people, 150,001 possible hair counts (0 to 150,000): at least 60 people share a count
```

Every random byte string comes out slightly longer than it went in: zlib adds a header and checksum and finds no patterns to exploit. The English-like text, built from a small vocabulary, shrinks to a fraction of its size. The counting shows that this is no failure of zlib. For n-bit strings there is always at least one more string of length n than all shorter strings put together, so at least one string cannot be mapped to a shorter one, and in practice most cannot be shrunk by much. A compressor is a bet that the files you care about are the rare compressible ones. The same principle gives the folk results at the end: 367 people must include a shared birthday, and in a city of nine million, at least 60 people share exactly the same number of hairs on their head, without anyone counting.

## 2. Clever pigeonholes

The art of a pigeonhole proof is choosing the boxes. Claim: among any n + 1 numbers chosen from 1, …, 2n, one divides another. Write each number as 2ᵏ times an odd number m, its **odd part**. There are only n odd numbers up to 2n, so two of the n + 1 chosen numbers share an odd part, and the smaller then divides the larger, since they differ only by a power of 2. The bound is sharp: n + 1, …, 2n is a set of n numbers with no divisibility pairs. A deeper example is the **Erdős–Szekeres theorem**: every sequence of n² + 1 distinct numbers has an increasing or a decreasing subsequence of length n + 1. Label each term by the length of the longest increasing subsequence ending there. If no label exceeds n, then by pigeonhole some n + 1 terms share a label, and those terms must form a decreasing subsequence.

::: math
\[ x = 2^k m,\; m \text{ odd} \le 2n \;\Rightarrow\; \text{two of } n+1 \text{ numbers share } m; \qquad \text{length } n^2 + 1 \Rightarrow \text{monotone subsequence of length } n + 1 \]
In code: for n = 2 to 7, search every subset of {1, …, 2n} of size n and n + 1 for one with no divisibility pair; then compute the longest monotone subsequences of random permutations of length n² + 1, and build a sequence of length n² that has none longer than n.
:::

Predict before running: for n = 5, how many 5-element subsets of {1, …, 10} avoid any divisibility pair?

```python type
def has_divisor_pair(s):
    return any(b % a == 0 for a, b in itertools.combinations(sorted(s), 2))

rows = []
for n in range(2, 8):
    U = range(1, 2 * n + 1)
    free_n = [s for s in itertools.combinations(U, n) if not has_divisor_pair(s)]
    free_n1 = [s for s in itertools.combinations(U, n + 1) if not has_divisor_pair(s)]
    rows.append({"n": n, "size-n subsets with no pair": len(free_n), "example": free_n[0] if free_n else None, "size-(n+1) subsets with no pair": len(free_n1)})
print(pd.DataFrame(rows).to_string(index=False))

def longest_increasing(seq):
    tails = []
    for x in seq:
        i = int(np.searchsorted(tails, x))
        tails[i:i + 1] = [x]
    return len(tails)

rng2 = np.random.default_rng(4)
print("\nErdős–Szekeres:")
for n in (3, 5, 10, 20):
    perms = [rng2.permutation(n * n + 1) for _ in range(500)]
    worst = min(max(longest_increasing(p), longest_increasing(-p)) for p in perms)
    blocks = [list(range(b * n + n - 1, b * n - 1, -1)) for b in range(n)]      # n decreasing blocks, increasing between blocks
    tight = [x for block in blocks for x in block]
    print(f"  n = {n:2d}: over 500 random sequences of length {n*n+1}, the smallest longest-monotone is {worst} (>= {n+1});"
          f"  a built sequence of length {n*n} has longest increasing {longest_increasing(tight)}, decreasing {longest_increasing([-x for x in tight])}")
```

```output
 n  size-n subsets with no pair                 example  size-(n+1) subsets with no pair
 2                            2                  (2, 3)                                0
 3                            3               (2, 3, 5)                                0
 4                            5            (2, 3, 5, 7)                                0
 5                            4         (4, 5, 6, 7, 9)                                0
 6                            6     (4, 5, 6, 7, 9, 11)                                0
 7                           12 (4, 5, 6, 7, 9, 11, 13)                                0

Erdős–Szekeres:
  n =  3: over 500 random sequences of length 10, the smallest longest-monotone is 4 (>= 4);  a built sequence of length 9 has longest increasing 3, decreasing 3
  n =  5: over 500 random sequences of length 26, the smallest longest-monotone is 6 (>= 6);  a built sequence of length 25 has longest increasing 5, decreasing 5
  n = 10: over 500 random sequences of length 101, the smallest longest-monotone is 14 (>= 11);  a built sequence of length 100 has longest increasing 10, decreasing 10
  n = 20: over 500 random sequences of length 401, the smallest longest-monotone is 33 (>= 21);  a built sequence of length 400 has longest increasing 20, decreasing 20
```

For every n tested, exhaustive search finds n-element subsets of {1, …, 2n} with no divisibility pair, the set n + 1, …, 2n among them, but not a single subset of size n + 1, exactly as the odd-part argument predicts. The search confirms the cases, and the argument covers every n at once. For n = 5, just four 5-element subsets avoid any divisibility pair, such as {4, 5, 6, 7, 9}, and none of the 6-element subsets do. In the Erdős–Szekeres experiment, every random sequence of length n² + 1 has a monotone subsequence of length at least n + 1, as promised, and usually much longer, about 2√(n²) = 2n for increasing ones alone in a random permutation. The built sequence shows the bound is sharp: n decreasing blocks of length n, arranged so that the blocks increase, have length n² and no increasing or decreasing subsequence longer than n. Pigeonhole guarantees the structure exists without saying where in the sequence to look.

## 3. Inclusion–exclusion

For two sets, |A ∪ B| = |A| + |B| − |A ∩ B|, because elements in both were counted twice. For three sets, adding the three sizes counts the triple overlap three times, subtracting the three pairwise overlaps removes it three times, so it must be added back once. In general, the size of a union is the alternating sum of the sizes of all intersections, over every non-empty collection of the sets. It is most useful when intersections are easy to count. The integers up to N divisible by 2 number ⌊N/2⌋, those divisible by 2 and 3 are those divisible by 6, ⌊N/6⌋, and so on. Counting the complement gives **Euler's totient** φ(N), the number of integers up to N that share no prime factor with N: φ(N) = N∏(1 − 1/p) over the primes p dividing N.

::: math
\[ \Big|\bigcup_{i=1}^k A_i\Big| = \sum_{\varnothing \ne S \subseteq \{1..k\}} (-1)^{|S|+1}\Big|\bigcap_{i \in S} A_i\Big|, \qquad \varphi(N) = N\prod_{p \mid N}\left(1 - \frac{1}{p}\right) \]
In code: count the integers up to 1,000,000 divisible by at least one of 2, 3, 5, 7 by inclusion–exclusion over all 15 non-empty subsets, and compare with brute force; then compute φ(N) by inclusion–exclusion over the prime factors of N for several N and check it against a direct count of numbers coprime to N.
:::

Predict before running: what fraction of integers are divisible by none of 2, 3, 5 and 7?

```python type
N = 1_000_000
primes = [2, 3, 5, 7]
terms = []
union = 0
for r in range(1, len(primes) + 1):
    for S in itertools.combinations(primes, r):
        size = N // math.prod(S)
        union += (-1) ** (r + 1) * size
        terms.append((S, size))
nums = np.arange(1, N + 1)
brute = int(np.sum((nums % 2 == 0) | (nums % 3 == 0) | (nums % 5 == 0) | (nums % 7 == 0)))
print("first terms:", ", ".join(f"{'*'.join(map(str, S))}: {sign}{size}" for (S, size), sign in zip(terms[:6], ["+"] * 4 + ["-"] * 2)), "...")
print(f"divisible by at least one of 2,3,5,7: inclusion-exclusion {union:,}, brute force {brute:,}")
print(f"divisible by none: {N - union:,} = {(N - union) / N:.4f} of all; product (1-1/p) = {math.prod(1 - 1 / p for p in primes):.4f}")

def prime_factors(m):
    out, d = [], 2
    while d * d <= m:
        if m % d == 0:
            out.append(d)
            while m % d == 0:
                m //= d
        d += 1
    return out + ([m] if m > 1 else [])

def phi_ie(m):
    ps = prime_factors(m)
    return sum((-1) ** r * (m // math.prod(S)) for r in range(len(ps) + 1) for S in itertools.combinations(ps, r))

rows = [{"N": m, "prime factors": prime_factors(m), "phi by inclusion-exclusion": phi_ie(m),
         "direct count": sum(math.gcd(k, m) == 1 for k in range(1, m + 1))} for m in (12, 30, 97, 360, 1001, 9699690 // 10)]
print(pd.DataFrame(rows).to_string(index=False))
```

```output
first terms: 2: +500000, 3: +333333, 5: +200000, 7: +142857, 2*3: -166666, 2*5: -100000 ...
divisible by at least one of 2,3,5,7: inclusion-exclusion 771,429, brute force 771,429
divisible by none: 228,571 = 0.2286 of all; product (1-1/p) = 0.2286
     N          prime factors  phi by inclusion-exclusion  direct count
    12                 [2, 3]                           4             4
    30              [2, 3, 5]                           8             8
    97                   [97]                          96            96
   360              [2, 3, 5]                          96            96
  1001            [7, 11, 13]                         720           720
969969 [3, 7, 11, 13, 17, 19]                      414720        414720
```

The fifteen inclusion–exclusion terms, four single divisors added, six pairs subtracted, four triples added and one quadruple subtracted, give exactly the brute-force count of 771,429 integers divisible by at least one of 2, 3, 5 and 7. The remaining 228,571 are divisible by none, a fraction 0.2286, matching (1 − 1/2)(1 − 1/3)(1 − 1/5)(1 − 1/7) = 48/210. That product is the same formula as Euler's totient, and the table confirms φ(N) for each N, from φ(12) = 4 to φ(97) = 96 for a prime, against direct counts of coprime numbers. Inclusion–exclusion turned a property that is hard to count directly, sharing no factor with N, into a sum of easy floor divisions. With more primes the number of terms doubles each time, 2ᵏ for k primes, which is why sieves are used in practice. The formula remains the reason they work.

::: challenge Counting by inclusion–exclusion [medium]
Write `count_divisible_by_any(N, divisors)` returning how many integers from 1 to N are divisible by at least one number in the list `divisors`, using inclusion–exclusion over all non-empty subsets and the least common multiple of each subset (the divisors need not be prime or coprime).
```python starter
def count_divisible_by_any(N, divisors):
    return sum(N // d for d in divisors)
```
```python solution
def count_divisible_by_any(N, divisors):
    total = 0
    for r in range(1, len(divisors) + 1):
        for S in itertools.combinations(divisors, r):
            total += (-1) ** (r + 1) * (N // math.lcm(*S))
    return total
```
```python test
assert count_divisible_by_any(30, [2, 3, 5]) == 22, "30 - phi-like count of 8."
assert count_divisible_by_any(100, [4, 6]) == 33, "25 + 16 - 8 (lcm 12)."
assert count_divisible_by_any(1000, [6, 10, 15]) == sum(1 for k in range(1, 1001) if k % 6 == 0 or k % 10 == 0 or k % 15 == 0), "Non-coprime divisors need the lcm."
"SUCCESS: You counted with inclusion-exclusion."
```
Hint: the multiples of both a and b are the multiples of lcm(a, b), not of a·b unless they are coprime.
:::

## 4. Derangements and the hat-check problem

At a party, n guests check their hats, and the hats are handed back at random. What is the probability that nobody gets their own hat? A permutation with no fixed point is a **derangement**. Inclusion–exclusion counts them. Let Aᵢ be the permutations fixing guest i. Any k specified guests can be fixed in (n − k)! ways, so the number of permutations fixing at least one guest is Σ(−1)^{k+1}C(n, k)(n − k)!, and the derangements are what is left: D(n) = n! Σₖ (−1)ᵏ/k!. That sum is the start of the series for e⁻¹, so the probability tends to 1/e ≈ 0.3679, and it is already within 0.001 of that for six guests. Remarkably, the answer hardly depends on n. Derangements also satisfy the recurrence D(n) = (n − 1)(D(n − 1) + D(n − 2)).

::: math
\[ D(n) = n!\sum_{k=0}^{n}\frac{(-1)^k}{k!} \approx \frac{n!}{e}, \qquad D(n) = (n-1)\big(D(n-1) + D(n-2)\big), \quad D(1) = 0,\; D(2) = 1 \]
In code: count derangements by brute force for n ≤ 8, by the inclusion–exclusion formula and by the recurrence; compare the probability with 1/e; and simulate 100,000 parties of 30 guests, also recording how many get their own hat back.
:::

Predict before running: at a party of 30, what is the average number of guests who get their own hat back?

```python type
def derangements_ie(m):
    return sum((-1) ** k * math.comb(m, k) * math.factorial(m - k) for k in range(m + 1))

D = {0: 1, 1: 0}
for m in range(2, 21):
    D[m] = (m - 1) * (D[m - 1] + D[m - 2])
rows = []
for m in range(1, 9):
    brute = sum(all(p[i] != i for i in range(m)) for p in itertools.permutations(range(m)))
    rows.append({"n": m, "brute force": brute, "inclusion-exclusion": derangements_ie(m), "recurrence": D[m],
                 "probability": round(D[m] / math.factorial(m), 6), "1/e": round(1 / math.e, 6)})
print(pd.DataFrame(rows).to_string(index=False))
print(f"n = 20: D/n! = {D[20] / math.factorial(20):.15f},  1/e = {1 / math.e:.15f}")

rng3 = np.random.default_rng(6)
parties = np.array([rng3.permutation(30) for _ in range(100_000)])
fixed = (parties == np.arange(30)).sum(axis=1)
print(f"\n100,000 parties of 30: nobody gets own hat {np.mean(fixed == 0):.4f}; mean number who do {fixed.mean():.3f}")
print("distribution of the number of guests with their own hat:", {k: round(float(np.mean(fixed == k)), 4) for k in range(5)})
print("Poisson(1) probabilities e^-1/k!:                         ", {k: round(math.exp(-1) / math.factorial(k), 4) for k in range(5)})
```

```output
 n  brute force  inclusion-exclusion  recurrence  probability      1/e
 1            0                    0           0     0.000000 0.367879
 2            1                    1           1     0.500000 0.367879
 3            2                    2           2     0.333333 0.367879
 4            9                    9           9     0.375000 0.367879
 5           44                   44          44     0.366667 0.367879
 6          265                  265         265     0.368056 0.367879
 7         1854                 1854        1854     0.367857 0.367879
 8        14833                14833       14833     0.367882 0.367879
n = 20: D/n! = 0.367879441171442,  1/e = 0.367879441171442

100,000 parties of 30: nobody gets own hat 0.3679; mean number who do 0.998
distribution of the number of guests with their own hat: {0: 0.3679, 1: 0.3686, 2: 0.184, 3: 0.0607, 4: 0.0151}
Poisson(1) probabilities e^-1/k!:                          {0: 0.3679, 1: 0.3679, 2: 0.1839, 3: 0.0613, 4: 0.0153}
```

Brute force, the inclusion–exclusion formula and the recurrence agree on every count: 1, 2, 9, 44, 265, … derangements. The probability of a derangement settles almost at once: 0.375 for four guests, 0.3667 for five, and by twenty guests it matches 1/e to 15 decimal places. The simulated parties of 30 agree, with about 36.8% of parties returning nobody's hat. The average number of guests who get their own hat is 1, whatever the party size, because each of n guests has a 1/n chance, and expectations add. The distribution of that number is almost exactly Poisson with mean 1: 1/e for none, 1/e for exactly one, 1/(2e) for two. Inclusion–exclusion explains the e: its alternating sum is the Taylor series of e⁻¹, cut off after n terms.

::: challenge Derangements [easy]
Write `derangements(n)` returning the number of permutations of n items with no fixed point, using the recurrence D(n) = (n − 1)(D(n − 1) + D(n − 2)) with D(0) = 1 and D(1) = 0.
```python starter
def derangements(n):
    return math.factorial(n) // 3
```
```python solution
def derangements(n):
    a, b = 1, 0                 # D(0), D(1)
    if n == 0:
        return 1
    for m in range(2, n + 1):
        a, b = b, (m - 1) * (a + b)
    return b
```
```python test
assert [derangements(m) for m in range(7)] == [1, 0, 1, 2, 9, 44, 265], "The first derangement numbers."
assert derangements(10) == 1334961, "D(10)."
assert abs(derangements(15) / math.factorial(15) - 1 / math.e) < 1e-12, "The probability tends to 1/e."
"SUCCESS: You counted derangements."
```
Hint: keep the last two values and update them as you go, like the Fibonacci recurrence.
:::

## 5. Onto functions and the coupon collector

How many functions from an n-element set onto an m-element set are there? The functions-as-mappings lesson counted them with Stirling numbers. Inclusion–exclusion gives an explicit formula. Let Aⱼ be the functions that miss output j. The functions missing a particular k outputs map into the other m − k, so there are (m − k)ⁿ of them, and the onto functions number Σₖ (−1)ᵏ C(m, k)(m − k)ⁿ. Divided by mⁿ, this is the probability that n random draws from m equally likely types include every type, the **coupon collector's** question: how many cereal boxes must you buy to collect all m cards? The expected number of draws to complete the set is m(1 + 1/2 + ⋯ + 1/m) ≈ m ln m, and inclusion–exclusion gives the whole distribution.

::: math
\[ \#\text{onto} = \sum_{k=0}^{m}(-1)^k\binom{m}{k}(m-k)^n, \qquad \Pr[\text{all } m \text{ types in } n \text{ draws}] = \sum_{k=0}^{m}(-1)^k\binom{m}{k}\left(1 - \frac{k}{m}\right)^n, \qquad \mathbb E[\text{draws}] = mH_m \]
In code: check the onto-function formula against brute-force enumeration for small sizes; then for m = 50 card types, compute the probability of a complete set after n draws for several n, compare it with 20,000 simulated collectors, and find the median and the expected number of draws.
:::

Predict before running: with 50 different cards, about how many boxes does a typical collector need to buy to complete the set?

```python type
def onto(n_, m_):
    return sum((-1) ** k * math.comb(m_, k) * (m_ - k) ** n_ for k in range(m_ + 1))

checks = all(onto(n_, m_) == sum(len(set(f)) == m_ for f in itertools.product(range(m_), repeat=n_)) for n_ in range(1, 7) for m_ in range(1, 5))
print("onto-function formula matches brute force for n <= 6, m <= 4:", checks, "  e.g. onto(5, 3) =", onto(5, 3))

m = 50
def p_complete(n_):
    return sum((-1) ** k * math.comb(m, k) * (1 - k / m) ** n_ for k in range(m + 1))

rng4 = np.random.default_rng(8)
draws_needed = []
for _ in range(20_000):
    seen, d = set(), 0
    while len(seen) < m:
        seen.add(int(rng4.integers(m))); d += 1
    draws_needed.append(d)
draws_needed = np.array(draws_needed)
rows = [{"boxes n": n_, "P(complete) formula": round(p_complete(n_), 4), "simulated": round(float(np.mean(draws_needed <= n_)), 4)} for n_ in (100, 150, 200, 250, 300, 400)]
print(pd.DataFrame(rows).to_string(index=False))
H = sum(1 / j for j in range(1, m + 1))
median_n = next(n_ for n_ in range(m, 2000) if p_complete(n_) >= 0.5)
print(f"\nexpected draws m*H_m = {m * H:.1f} (simulated mean {draws_needed.mean():.1f}); median from the formula {median_n} (simulated {int(np.median(draws_needed))}); m ln m = {m * math.log(m):.1f}")
```

```output
onto-function formula matches brute force for n <= 6, m <= 4: True   e.g. onto(5, 3) = 150
 boxes n  P(complete) formula  simulated
     100               0.0002     0.0001
     150               0.0676     0.0663
     200               0.3983     0.3943
     250               0.7215     0.7119
     300               0.8891     0.8870
     400               0.9846     0.9833

expected draws m*H_m = 225.0 (simulated mean 226.0); median from the formula 214 (simulated 216); m ln m = 195.6
```

The inclusion–exclusion formula for onto functions matches brute-force enumeration for every small case, for example 150 onto functions from 5 elements to 3, the number found by counting in the functions lesson. For a collector of 50 cards, the formula's probability of a complete set matches 20,000 simulated collectors at every number of boxes. After 100 boxes, twice the number of cards, a complete set is very unlikely. After 200 boxes the chance is still only about 40%, and after 400 it is nearly certain. The expected number of boxes is 50·H₅₀ ≈ 225, and the median, about 215, is a little lower, because the distribution has a long right tail: the last few missing cards each take about 50 boxes on average to find. This is why collections are designed with many cards: the final cards drive sales. Inclusion–exclusion produced the whole distribution from the simple fact that the functions avoiding k given outputs number (m − k)ⁿ. The next lesson studies the numbers that appear in these sums, the binomial coefficients and Pascal's triangle.

## Reference: pigeonhole and inclusion–exclusion

- Pigeonhole: n objects in m boxes put at least ⌈n/m⌉ in some box; no lossless compressor shrinks every file (2ⁿ vs 2ⁿ − 1).
- Choose boxes cleverly: odd parts (n + 1 numbers from 1..2n contain a divisibility pair); Erdős–Szekeres (n² + 1 terms → monotone run of n + 1).
- Inclusion–exclusion: |∪Aᵢ| = Σ(−1)^{|S|+1}|∩_{S}Aᵢ|; count complements via easy intersections; φ(N) = N∏(1 − 1/p).
- Derangements: D(n) = n!Σ(−1)ᵏ/k! ≈ n!/e; D(n) = (n − 1)(D(n − 1) + D(n − 2)); fixed points ≈ Poisson(1).
- Onto functions: Σ(−1)ᵏC(m, k)(m − k)ⁿ; coupon collector: E = mH_m ≈ m ln m.

As a transfer task, count the integers from 1 to 10⁶ that are not perfect squares, cubes or fifth powers, using inclusion–exclusion over the exponents (a number that is both a square and a cube is a sixth power), and check your count with a direct search; then find how many 8-character passwords from 26 lowercase letters use all five vowels at least once. The next lesson is binomial coefficients and Pascal's triangle.
