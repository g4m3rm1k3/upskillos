# Binomial coefficients and Pascal's triangle

The number of ways to choose k things from n, written C(n, k) or "n choose k", turns up everywhere: in probabilities of coin tosses, in counting paths on a grid, in the expansion of (a + b)ⁿ (hence the name *binomial coefficient*), in error-correcting codes and in the analysis of algorithms. Arranged in rows, with each entry the sum of the two above it, they form **Pascal's triangle**, which hides a remarkable amount of structure: fractal patterns when coloured by divisibility, exact rules for which entries a prime divides, and the bell curve emerging in the long rows. The basic formula C(n, k) = n!/(k!(n − k)!) was covered in the counting lesson. This lesson is about using and understanding the numbers.

This lesson computes binomial coefficients safely, from small exact values to astronomically large ones; proves identities by counting the same thing two ways and checks them; colours Pascal's triangle modulo 2 and other primes, explained by the theorems of Lucas and Kummer; approximates the central coefficients and whole rows, connecting to the normal distribution; and counts balanced bracket sequences and binary trees with the **Catalan numbers**.

Prerequisites: [counting possibilities](#/notebook-lab?lesson=math-counting-possibilities), [mathematical induction](#/notebook-lab?lesson=math-induction) and [pigeonhole and inclusion–exclusion](#/notebook-lab?lesson=math-pigeonhole-and-inclusion-exclusion). Run the demos in order: the first one imports the libraries the rest use.

## 1. Computing C(n, k)

Pascal's rule C(n, k) = C(n − 1, k − 1) + C(n − 1, k) says that a choice of k from n either includes the last item (then k − 1 more come from the other n − 1) or does not (then all k do). Building rows with it needs only addition. To compute one coefficient directly, the multiplicative formula C(n, k) = ∏ᵢ₌₁ᵏ (n − k + i)/i keeps every intermediate value an integer if the division is done after each multiplication, and it never forms the huge factorials. In floating point, n! overflows past n = 170, so huge coefficients are handled through logarithms: ln C(n, k) = lnΓ(n + 1) − lnΓ(k + 1) − lnΓ(n − k + 1), using the log-gamma function. Python's integers have unlimited size, so math.comb is exact at any size, but fixed-size arithmetic, as in NumPy or most other languages, overflows silently.

::: math
\[ \binom{n}{k} = \binom{n-1}{k-1} + \binom{n-1}{k}, \qquad \binom{n}{k} = \prod_{i=1}^{k}\frac{n - k + i}{i}, \qquad \ln\binom{n}{k} = \ln\Gamma(n+1) - \ln\Gamma(k+1) - \ln\Gamma(n-k+1) \]
In code: build the first rows of Pascal's triangle by addition; compute C(n, k) four ways (exact integers, the multiplicative formula, floating-point factorials and log-gamma) for growing n; and show where 64-bit integers and floats break.
:::

Predict before running: C(100, 50) has how many digits?

```python type
import itertools
import math
import random
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

row = [1]
for r in range(9):
    print(f"{r}: " + " ".join(f"{x:3d}" for x in row).center(60))
    row = [1] + [row[i] + row[i + 1] for i in range(len(row) - 1)] + [1]

def comb_mult(n, k):
    k = min(k, n - k)
    c = 1
    for i in range(1, k + 1):
        c = c * (n - k + i) // i          # exact: the product of i consecutive integers is divisible by i!
    return c

def comb_float_fact(n, k):
    try:                                   # floating-point factorials, as most languages would compute them
        return float(math.factorial(n)) / (float(math.factorial(k)) * float(math.factorial(n - k)))
    except OverflowError:
        return float("inf")

rows = []
for n in (20, 60, 100, 200, 1000, 2000):
    k = n // 2
    exact = math.comb(n, k)
    log_val = math.lgamma(n + 1) - math.lgamma(k + 1) - math.lgamma(n - k + 1)
    int64 = np.int64(1)
    with np.errstate(over="ignore"):
        for i in range(1, k + 1):
            int64 = int64 * np.int64(n - k + i) // np.int64(i)
    rows.append({"n": n, "k": k, "digits": len(str(exact)), "multiplicative = exact": comb_mult(n, k) == exact,
                 "float factorials": f"{comb_float_fact(n, k):.6e}", "exp(log-gamma)": f"{math.exp(log_val) if log_val < 709 else float('inf'):.6e}",
                 "log10 via lgamma": round(log_val / math.log(10), 3), "int64 loop correct": int(int64) == exact})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
0:                               1
1:                             1   1
2:                           1   2   1
3:                         1   3   3   1
4:                       1   4   6   4   1
5:                     1   5  10  10   5   1
6:                   1   6  15  20  15   6   1
7:                 1   7  21  35  35  21   7   1
8:               1   8  28  56  70  56  28   8   1
   n    k  digits  multiplicative = exact float factorials exp(log-gamma)  log10 via lgamma  int64 loop correct
  20   10       6                    True     1.847560e+05   1.847560e+05             5.267                True
  60   30      18                    True     1.182646e+17   1.182646e+17            17.073                True
 100   50      30                    True     1.008913e+29   1.008913e+29            29.004               False
 200  100      59                    True              inf   9.054851e+58            58.957               False
1000  500     300                    True              inf  2.702882e+299           299.432               False
2000 1000     601                    True              inf            inf           600.311               False
```

The triangle builds row by row with nothing but addition, and the rows are symmetric because choosing k items to take is the same as choosing n − k to leave. The multiplicative formula agrees with the exact value at every size, even C(1000, 500), which has 300 digits. C(100, 50) has 30 digits, about 10²⁹. The other methods fail in instructive ways. Floating-point factorials overflow once n passes 170, so they give infinity for n = 200 even though the coefficient itself, about 10⁵⁹, fits easily in a float. Log-gamma never overflows: for C(2000, 1000), about 10⁶⁰⁰, the value itself is beyond floating point and exponentiating gives infinity, yet its logarithm, 600.311 in base 10, is computed accurately. The 64-bit integer loop is correct for small n but goes wrong silently once intermediate products pass 9.2 × 10¹⁸, which happens already by n = 100. The safe recipe is exact integers when available, logarithms for probabilities, and never raw factorials.

::: challenge Pascal's rule [easy]
Write `pascal_row(n)` returning row n of Pascal's triangle as a list (row 0 is [1]), built with Pascal's rule from the previous row, not with factorials.
```python starter
def pascal_row(n):
    return [1] * (n + 1)
```
```python solution
def pascal_row(n):
    row = [1]
    for _ in range(n):
        row = [1] + [row[i] + row[i + 1] for i in range(len(row) - 1)] + [1]
    return row
```
```python test
assert pascal_row(0) == [1] and pascal_row(4) == [1, 4, 6, 4, 1], "Small rows."
assert pascal_row(30) == [math.comb(30, k) for k in range(31)], "Row 30 must match math.comb."
assert sum(pascal_row(20)) == 2**20, "Row sums are powers of 2."
"SUCCESS: You built Pascal's triangle."
```
Hint: each new row starts and ends with 1, and each inner entry is the sum of the two entries above it.
:::

## 2. Identities by double counting

Binomial identities are often proved by **double counting**: count one collection in two different ways, and the two answers must be equal. Row sums: Σₖ C(n, k) = 2ⁿ, because both sides count all subsets of an n-element set, the left by size and the right by deciding in or out for each element. **Vandermonde's identity**, Σₖ C(m, k)C(n, r − k) = C(m + n, r), counts committees of r from m women and n men, split by how many women. The **hockey-stick identity**, Σᵢ₌ᵣⁿ C(i, r) = C(n + 1, r + 1), counts (r + 1)-subsets of {0, …, n} by their largest element. These proofs explain why an identity holds, which a numerical check cannot. A numerical check over many cases is still the right way to catch a mistyped identity.

::: math
\[ \sum_k \binom{n}{k} = 2^n, \qquad \sum_k \binom{m}{k}\binom{n}{r-k} = \binom{m+n}{r}, \qquad \sum_{i=r}^{n}\binom{i}{r} = \binom{n+1}{r+1}, \qquad \sum_k \binom{n}{k}^2 = \binom{2n}{n} \]
In code: check five identities over all small parameters with exact integers, including one deliberately wrong version, and confirm the committee interpretation of Vandermonde by listing actual committees for a small case.
:::

Predict before running: Σₖ (−1)ᵏ C(n, k), the alternating row sum, equals what for n ≥ 1?

```python type
C = math.comb
identities = {
    "row sum = 2^n": lambda: all(sum(C(n, k) for k in range(n + 1)) == 2**n for n in range(0, 40)),
    "alternating row sum = 0 (n >= 1)": lambda: all(sum((-1) ** k * C(n, k) for k in range(n + 1)) == 0 for n in range(1, 40)),
    "Vandermonde": lambda: all(sum(C(m, k) * C(n, r - k) for k in range(r + 1)) == C(m + n, r) for m in range(12) for n in range(12) for r in range(m + n + 1)),
    "hockey stick": lambda: all(sum(C(i, r) for i in range(r, n + 1)) == C(n + 1, r + 1) for n in range(30) for r in range(n + 1)),
    "sum of squares = C(2n, n)": lambda: all(sum(C(n, k) ** 2 for k in range(n + 1)) == C(2 * n, n) for n in range(40)),
    "WRONG: sum of squares = C(2n, n-1)": lambda: all(sum(C(n, k) ** 2 for k in range(n + 1)) == C(2 * n, n - 1) for n in range(1, 40)),
}
for name, check in identities.items():
    print(f"{name:36s} {check()}")

women, men = ["Ann", "Bea", "Cy"], ["Dan", "Eli", "Fay", "Gus"]
committees = list(itertools.combinations(women + men, 3))
by_women = {k: sum(1 for c in committees if sum(p in women for p in c) == k) for k in range(4)}
print(f"\ncommittees of 3 from 3 women and 4 men: {len(committees)} = C(7, 3) = {C(7, 3)}")
print("split by number of women:", by_women, "=", {k: C(3, k) * C(4, 3 - k) for k in range(4)})
```

```output
row sum = 2^n                        True
alternating row sum = 0 (n >= 1)     True
Vandermonde                          True
hockey stick                         True
sum of squares = C(2n, n)            True
WRONG: sum of squares = C(2n, n-1)   False

committees of 3 from 3 women and 4 men: 35 = C(7, 3) = 35
split by number of women: {0: 4, 1: 18, 2: 12, 3: 1} = {0: 4, 1: 18, 2: 12, 3: 1}
```

Every true identity holds across all the parameters tested, and the deliberately wrong one fails. The alternating row sum is 0 for every n ≥ 1, because the even-sized and odd-sized subsets of a non-empty set are equally many: toggling one fixed element pairs them off. The committee listing makes Vandermonde concrete. The 35 committees of 3 drawn from 3 women and 4 men split into 4 with no women, 18 with one, 12 with two and 1 with three, and each count is C(3, k)·C(4, 3 − k), so their sum is C(7, 3). The sum of squares Σ C(n, k)² = C(2n, n) is Vandermonde with m = n = r, using C(n, k) = C(n, n − k). Many identities that look unrelated are the same counting argument in disguise, and a numerical check across many parameters catches typos that a quick glance does not.

## 3. Pascal's triangle modulo a prime

Colour each entry of Pascal's triangle by whether it is odd or even, and the **Sierpiński triangle** appears, a fractal of triangles inside triangles. **Lucas's theorem** explains it. Write n and k in base p, a prime. Then C(n, k) ≡ ∏ C(nᵢ, kᵢ) (mod p), the product over digits. For p = 2 each digit factor is C(0, 0), C(1, 0) or C(1, 1), all 1, or C(0, 1) = 0, so C(n, k) is odd exactly when every 1 bit of k is also a 1 bit of n, which in code is `k & n == k`. Row n therefore has 2^{(number of 1 bits in n)} odd entries. **Kummer's theorem** goes further: the exact power of p dividing C(n, k) is the number of carries when k and n − k are added in base p.

::: math
\[ \binom{n}{k} \equiv \prod_i \binom{n_i}{k_i} \pmod p \;\;(\text{Lucas}), \qquad \binom{n}{k} \text{ odd} \iff k \,\&\, n = k, \qquad v_p\!\binom{n}{k} = \#\text{carries in } k + (n-k) \text{ base } p \]
In code: draw the first 64 rows modulo 2 as text and as an image; check Lucas's theorem for p = 2, 3, 5 on all n < 200; check the count of odd entries per row; and check Kummer's theorem against direct factor counts.
:::

Predict before running: how many odd entries are in row 255 of Pascal's triangle? And in row 256?

```python type
for n in range(16):
    print(" " * (16 - n) + " ".join("#" if math.comb(n, k) % 2 else "." for k in range(n + 1)))

def lucas(n, k, p):
    result = 1
    while n or k:
        ni, ki = n % p, k % p
        if ki > ni:
            return 0
        result = result * math.comb(ni, ki) % p
        n //= p; k //= p
    return result

for p in (2, 3, 5):
    ok = all(lucas(n, k, p) == math.comb(n, k) % p for n in range(200) for k in range(n + 1))
    print(f"Lucas's theorem mod {p} holds for all n < 200: {ok}")
print("odd entries in row n = 2^(bits of n):", all(sum(math.comb(n, k) % 2 for k in range(n + 1)) == 2 ** bin(n).count("1") for n in range(300)))
print(f"row 255: {2 ** bin(255).count('1')} odd entries; row 256: {2 ** bin(256).count('1')}")

def vp(x, p):
    c = 0
    while x % p == 0:
        x //= p; c += 1
    return c

def carries(a, b, p):
    c, carry = 0, 0
    while a or b or carry:
        s = a % p + b % p + carry
        carry = 1 if s >= p else 0
        c += carry
        a //= p; b //= p
    return c

print("Kummer's theorem for p = 2, 3, 7 and n < 150:", all(vp(math.comb(n, k), p) == carries(k, n - k, p) for p in (2, 3, 7) for n in range(1, 150) for k in range(n + 1)))
img = np.array([[math.comb(n, k) % 2 if k <= n else 0 for k in range(128)] for n in range(128)])
plt.figure(figsize=(5, 5)); plt.imshow(img, cmap="Greys", interpolation="nearest"); plt.title("Pascal's triangle mod 2 (odd = dark)"); plt.axis("off"); plt.show()
```

```output
                #
               # #
              # . #
             # # # #
            # . . . #
           # # . . # #
          # . # . # . #
         # # # # # # # #
        # . . . . . . . #
       # # . . . . . . # #
      # . # . . . . . # . #
     # # # # . . . . # # # #
    # . . . # . . . # . . . #
   # # . . # # . . # # . . # #
  # . # . # . # . # . # . # . #
 # # # # # # # # # # # # # # # #
Lucas's theorem mod 2 holds for all n < 200: True
Lucas's theorem mod 3 holds for all n < 200: True
Lucas's theorem mod 5 holds for all n < 200: True
odd entries in row n = 2^(bits of n): True
row 255: 256 odd entries; row 256: 2
Kummer's theorem for p = 2, 3, 7 and n < 150: True
```

The odd entries form the Sierpiński pattern: rows 0 to 3 make a triangle, rows 4 to 7 repeat it twice with an empty triangle between, and so on at every scale. Lucas's theorem holds for every n < 200 and each of the three primes tested, so a coefficient's remainder modulo p depends only on the base-p digits of n and k, which is why the same picture repeats at the scales p, p², p³. Row 255 = 11111111 in binary has all 2⁸ = 256 entries odd, and row 256 = 100000000 has only 2: the first and last. Every coefficient C(256, k) with 0 < k < 256 is even. Kummer's theorem matches direct factor counts throughout: the number of times p divides C(n, k) is the number of carries when adding k and n − k in base p. These results let C(n, k) mod p be computed for gigantic n in a few digit operations, which is used in combinatorics programs and competitive programming.

::: challenge Binomial coefficients modulo a prime [medium]
Write `binom_mod(n, k, p)` returning C(n, k) mod p for a prime p and possibly huge n, using Lucas's theorem: multiply C(nᵢ, kᵢ) over the base-p digits, returning 0 if any kᵢ > nᵢ.
```python starter
def binom_mod(n, k, p):
    return math.comb(n % p, k % p) % p
```
```python solution
def binom_mod(n, k, p):
    result = 1
    while n or k:
        ni, ki = n % p, k % p
        if ki > ni:
            return 0
        result = result * math.comb(ni, ki) % p
        n //= p
        k //= p
    return result
```
```python test
assert all(binom_mod(n, k, 3) == math.comb(n, k) % 3 for n in range(60) for k in range(n + 1)), "Must agree with exact values mod 3."
assert binom_mod(2**60 - 1, 123456789, 2) == 1 and binom_mod(2**60, 2**30, 2) == 0, "Huge arguments: every bit of k inside n gives 1, otherwise 0."
assert binom_mod(1000, 500, 7) == math.comb(1000, 500) % 7, "Matches the exact value mod 7."
"SUCCESS: You computed binomial coefficients modulo a prime."
```
Hint: peel off the last base-p digit of n and k together, multiply the small coefficient into the result, and divide both by p.
:::

## 4. The shape of a row: Stirling and the bell curve

How big is the middle coefficient C(2n, n)? Stirling's approximation n! ≈ √(2πn)(n/e)ⁿ gives C(2n, n) ≈ 4ⁿ/√(πn): almost all of the 2²ⁿ subsets, divided by a slowly growing factor. So the probability of exactly n heads in 2n fair tosses, C(2n, n)/4ⁿ ≈ 1/√(πn), falls only slowly. With 100 tosses, exactly 50 heads happens about 8% of the time. The whole row, divided by 2ⁿ, is the binomial distribution of the number of heads, and it approaches the normal curve with mean n/2 and standard deviation √n/2, the de Moivre–Laplace theorem, the first version of the central limit theorem. The approximation is excellent near the middle but poor far out in the tails, where the relative error grows.

::: math
\[ \binom{2n}{n} \approx \frac{4^n}{\sqrt{\pi n}}, \qquad \frac{1}{2^n}\binom{n}{k} \approx \frac{1}{\sqrt{2\pi}\,\sigma}\,e^{-(k - n/2)^2/(2\sigma^2)}, \quad \sigma = \frac{\sqrt n}{2} \]
In code: compare C(2n, n) with 4ⁿ/√(πn) for growing n; then compare row 100 of Pascal's triangle, divided by 2¹⁰⁰, with the normal density at the centre, at 2σ and at 5σ, and plot both.
:::

Predict before running: in 100 fair tosses, how much more likely is exactly 50 heads than exactly 60 heads?

```python type
rows = []
for n in (5, 10, 50, 100, 500):
    exact = math.comb(2 * n, n)
    approx = 4**n / math.sqrt(math.pi * n)
    rows.append({"n": n, "C(2n, n)": f"{exact:.6e}", "4^n / sqrt(pi n)": f"{approx:.6e}", "ratio approx/exact": round(approx / exact, 5),
                 "1/(8n) correction": round(1 + 1 / (8 * n), 5)})
print(pd.DataFrame(rows).to_string(index=False))

N = 100
sigma = math.sqrt(N) / 2
probs = np.array([math.comb(N, k) / 2**N for k in range(N + 1)])
normal = lambda k: math.exp(-((k - N / 2) ** 2) / (2 * sigma**2)) / (math.sqrt(2 * math.pi) * sigma)
print(f"\nrow {N}: P(50 heads) = {probs[50]:.5f}, P(60 heads) = {probs[60]:.6f}, ratio {probs[50] / probs[60]:.2f}")
for k in (50, 60, 75, 85):
    print(f"   k = {k}: {abs(k - 50) / sigma:.0f} sigma from centre, binomial {probs[k]:.3e}, normal {normal(k):.3e}, normal/binomial = {normal(k) / probs[k]:.3f}")
ks = np.arange(N + 1)
plt.figure(figsize=(7, 3)); plt.bar(ks, probs, width=1.0, alpha=0.5, label="C(100, k) / 2^100")
plt.plot(ks, [normal(k) for k in ks], "k-", lw=1, label="normal, mean 50, sd 5"); plt.xlim(25, 75); plt.legend(); plt.xlabel("k heads"); plt.show()
```

```output
  n      C(2n, n) 4^n / sqrt(pi n)  ratio approx/exact  1/(8n) correction
  5  2.520000e+02     2.583688e+02             1.02527            1.02500
 10  1.847560e+05     1.870790e+05             1.01257            1.01250
 50  1.008913e+29     1.011439e+29             1.00250            1.00250
100  9.054851e+58     9.066177e+58             1.00125            1.00125
500 2.702882e+299    2.703558e+299             1.00025            1.00025

row 100: P(50 heads) = 0.07959, P(60 heads) = 0.010844, ratio 7.34
   k = 50: 0 sigma from centre, binomial 7.959e-02, normal 7.979e-02, normal/binomial = 1.003
   k = 60: 2 sigma from centre, binomial 1.084e-02, normal 1.080e-02, normal/binomial = 0.996
   k = 75: 5 sigma from centre, binomial 1.913e-07, normal 2.973e-07, normal/binomial = 1.554
   k = 85: 7 sigma from centre, binomial 1.998e-13, normal 1.827e-12, normal/binomial = 9.142
```

The approximation 4ⁿ/√(πn) is good to a few per cent already at n = 5 and improves steadily; its ratio to the exact value is almost exactly 1 + 1/(8n), the next term of the Stirling series, so the relative error falls in proportion to 1/n. In row 100, exactly 50 heads has probability about 0.080 and exactly 60 heads about 0.011, about seven times less likely. The normal curve with mean 50 and standard deviation 5 matches the binomial probabilities to within half a per cent at the centre and at 2σ, but at 5σ (75 heads) it is 55% too high, and at 7σ (85 heads) about nine times too high. The bars and the curve look identical in the plot because the tails are invisible at that scale. That is the usual lesson for normal approximations: excellent where the probability is, unreliable for rare events, which is exactly where risk calculations need accuracy.

## 5. Catalan numbers

How many ways can n pairs of brackets be balanced? For n = 3 there are five: ((())), (()()), (())(), ()(()), ()()(). The counts 1, 1, 2, 5, 14, 42, … are the **Catalan numbers**, and they count a remarkable range of other things: binary trees with n internal nodes, ways to triangulate a polygon with n + 2 sides, mountain profiles of n up-steps and n down-steps that never dip below the start, and ways to multiply n + 1 matrices with parentheses. They satisfy the recurrence Cₙ₊₁ = Σᵢ CᵢCₙ₋ᵢ: a balanced sequence is ( A ) B, where A and B are balanced and A uses i of the n remaining pairs. The closed form is Cₙ = C(2n, n)/(n + 1), and they grow like 4ⁿ/(n^{3/2}√π).

::: math
\[ C_{n+1} = \sum_{i=0}^{n} C_i C_{n-i}, \quad C_0 = 1, \qquad C_n = \frac{1}{n+1}\binom{2n}{n}, \qquad C_n \sim \frac{4^n}{n^{3/2}\sqrt\pi} \]
In code: count balanced bracket sequences by brute force over all 2²ⁿ strings, count binary tree shapes and polygon triangulations by their recurrences, and compare all three with C(2n, n)/(n + 1) and the asymptotic formula.
:::

Predict before running: how many balanced sequences of 10 pairs of brackets are there?

```python type
def balanced(s):
    depth = 0
    for ch in s:
        depth += 1 if ch == "(" else -1
        if depth < 0:
            return False
    return depth == 0

brute = [sum(balanced(s) for s in itertools.product("()", repeat=2 * n)) for n in range(9)]

catalan_rec = [1]
for m in range(20):
    catalan_rec.append(sum(catalan_rec[i] * catalan_rec[m - i] for i in range(m + 1)))

def trees(n, memo={0: 1}):
    if n not in memo:
        memo[n] = sum(trees(left) * trees(n - 1 - left) for left in range(n))   # root, left subtree, right subtree
    return memo[n]

def triangulations(sides, memo={}):
    if sides <= 3:
        return 1
    if sides not in memo:
        # the triangle on the base edge (0, sides-1) has its third corner at vertex j, leaving polygons of j+1 and sides-j sides
        memo[sides] = sum(triangulations(j + 1) * triangulations(sides - j) for j in range(1, sides - 1))
    return memo[sides]

rows = []
for n in range(9):
    closed = math.comb(2 * n, n) // (n + 1)
    rows.append({"n": n, "brackets (brute force)": brute[n], "recurrence": catalan_rec[n], "binary trees": trees(n),
                 "triangulations of (n+2)-gon": triangulations(n + 2) if n >= 1 else 1, "C(2n,n)/(n+1)": closed})
print(pd.DataFrame(rows).to_string(index=False))
for n in (10, 20):
    print(f"n = {n}: C_n = {catalan_rec[n]:,};  asymptotic 4^n/(n^1.5 sqrt(pi)) = {4**n / (n**1.5 * math.sqrt(math.pi)):,.0f}")
```

```output
 n  brackets (brute force)  recurrence  binary trees  triangulations of (n+2)-gon  C(2n,n)/(n+1)
 0                       1           1             1                            1              1
 1                       1           1             1                            1              1
 2                       2           2             2                            2              2
 3                       5           5             5                            5              5
 4                      14          14            14                           14             14
 5                      42          42            42                           42             42
 6                     132         132           132                          132            132
 7                     429         429           429                          429            429
 8                    1430        1430          1430                         1430           1430
n = 10: C_n = 16,796;  asymptotic 4^n/(n^1.5 sqrt(pi)) = 18,708
n = 20: C_n = 6,564,120,420;  asymptotic 4^n/(n^1.5 sqrt(pi)) = 6,935,533,866
```

Five different counts agree at every size: brute force over all bracket strings, the recurrence, binary tree shapes, triangulations of polygons and the closed form C(2n, n)/(n + 1). The recurrences are the same once their decompositions are seen: a binary tree is a root with a left and right subtree, and a balanced sequence is ( A ) B. Each splits into two smaller objects of the same kind. Ten pairs of brackets can be balanced in 16,796 ways, and twenty in 6,564,120,420. The asymptotic formula overestimates noticeably at n = 10 and less at n = 20, since its relative error falls like 1/n. Catalan numbers matter in computing: they count the possible shapes of a binary search tree, the ways a parser can group an expression, and the orders in which a chain of matrices can be multiplied, the problem dynamic programming solves without trying them all. The next lesson packs whole sequences like these into single functions: generating functions.

## Reference: binomial coefficients and Pascal's triangle

- Pascal's rule C(n, k) = C(n − 1, k − 1) + C(n − 1, k); multiplicative formula stays exact; use lgamma for logarithms; raw factorials overflow.
- Double counting: Σ C(n, k) = 2ⁿ; Vandermonde Σ C(m, k)C(n, r − k) = C(m + n, r); hockey stick; Σ C(n, k)² = C(2n, n).
- Mod p: Lucas C(n, k) ≡ ∏ C(nᵢ, kᵢ); odd iff k & n = k; row n has 2^{popcount(n)} odd entries; Kummer: v_p = number of carries.
- C(2n, n) ≈ 4ⁿ/√(πn) (ratio ≈ 1 + 1/(8n)); rows approach the normal curve near the centre, not in the far tails.
- Catalan Cₙ = C(2n, n)/(n + 1): brackets, binary trees, triangulations; Cₙ₊₁ = Σ CᵢCₙ₋ᵢ.

As a transfer task, count the lattice paths from (0, 0) to (n, n) using unit steps right and up that never go above the diagonal, by brute force for n ≤ 8, and check that they give the Catalan numbers; then count the paths to (10, 10) that touch the diagonal only at the start and end. The next lesson is generating functions.
