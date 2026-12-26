# Divisibility, primes and the Euclidean algorithm

Number theory begins with one relation: a **divides** b, written a | b, when b = ka for some integer k. From it come the greatest common divisor, the primes, and the fact that every whole number is a product of primes in exactly one way. These ideas are 2,300 years old and also very current. Every secure web connection relies on the gap between how easily a computer finds a gcd or tests a number for primality and how hard it finds factorising a large number. The fractions lesson used Euclid's algorithm to put fractions in lowest terms. This lesson looks inside it and goes further.

This lesson extends Euclid's algorithm to solve equations ax + by = c in whole numbers, as in coin and jug puzzles; measures how fast Euclid's algorithm is and why Fibonacci numbers are its worst case; sieves the primes up to ten million and compares their count with the **prime number theorem**; uses unique factorisation to count divisors and find perfect numbers, and meets a number system where factorisation is not unique; and finds the probability that two random numbers share no factor, 6/π².

Prerequisites: [fractions and exact arithmetic](#/notebook-lab?lesson=math-fractions-and-exact-arithmetic), [proof techniques](#/notebook-lab?lesson=math-proof-techniques) and [mathematical induction](#/notebook-lab?lesson=math-induction). Run the demos in order: the first one imports the libraries the rest use.

## 1. Bézout's identity and the extended algorithm

Euclid's algorithm replaces (a, b) by (b, a mod b) until the remainder is 0, and the last non-zero remainder is gcd(a, b). Each remainder is a combination of the previous two, r = a − qb, so by tracking the coefficients, every remainder, and finally the gcd itself, can be written as ax + by for integers x and y. This is **Bézout's identity**, and the bookkeeping is the **extended Euclidean algorithm**. It answers a whole family of questions. The equation ax + by = c has whole-number solutions exactly when gcd(a, b) divides c, since the left side is always a multiple of the gcd. Once one solution is known, all the others follow by adding a multiple of b/g to x and taking the same multiple of a/g away from y. With only non-negative x and y allowed, as with coins of two values a and b that share no factor, every amount above ab − a − b can be paid, and exactly (a − 1)(b − 1)/2 amounts cannot.

::: math
\[ \gcd(a, b) = ax + by, \qquad ax + by = c \text{ solvable} \iff \gcd(a, b) \mid c, \qquad (x, y) \to \left(x + \tfrac{b}{g}t,\; y - \tfrac{a}{g}t\right) \]
In code: run the extended algorithm on (240, 46) and print each step's quotient, remainder and coefficients; solve 240x + 46y = 14 and list solutions; find the amounts that cannot be paid with coins of 7 and 11 by brute force; and list which volumes can be measured with jugs of 6 and 9 litres or of 5 and 7 litres.
:::

Predict before running: with coins worth 7 and 11, what is the largest amount that cannot be paid exactly?

```python type
import itertools
import math
import random
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from collections import deque
from scipy.special import expi

def extended_gcd(a, b, show=False):
    old_r, r, old_x, x, old_y, y = a, b, 1, 0, 0, 1
    rows = [{"q": "", "r": a, "x": 1, "y": 0}, {"q": "", "r": b, "x": 0, "y": 1}]
    while r:
        q = old_r // r
        old_r, r = r, old_r - q * r
        old_x, x = x, old_x - q * x
        old_y, y = y, old_y - q * y
        rows.append({"q": q, "r": r, "x": x, "y": y})
    if show:
        print(pd.DataFrame(rows).to_string(index=False))
    return old_r, old_x, old_y

g, x, y = extended_gcd(240, 46, show=True)
print(f"gcd(240, 46) = {g} = 240 * {x} + 46 * {y} = {240 * x + 46 * y}")
c = 14
x0, y0 = x * (c // g), y * (c // g)
sols = [(x0 + (46 // g) * t, y0 - (240 // g) * t) for t in range(-2, 3)]
print(f"240x + 46y = {c}: solutions {sols}, all valid: {all(240 * a + 46 * b == c for a, b in sols)}")
print("240x + 46y = 15 has a solution:", 15 % g == 0)

a_coin, b_coin = 7, 11
payable = {7 * i + 11 * j for i in range(30) for j in range(20)}
unpayable = [m for m in range(1, 200) if m not in payable]
print(f"\ncoins {a_coin} and {b_coin}: {len(unpayable)} amounts cannot be paid, the largest is {max(unpayable)};"
      f"  ab - a - b = {a_coin * b_coin - a_coin - b_coin}, (a-1)(b-1)/2 = {(a_coin - 1) * (b_coin - 1) // 2}")

def measurable(A, B):
    seen, q = {(0, 0)}, deque([(0, 0)])
    while q:
        u, v = q.popleft()
        pour_uv, pour_vu = min(u, B - v), min(v, A - u)
        for state in ((A, v), (u, B), (0, v), (u, 0), (u - pour_uv, v + pour_uv), (u + pour_vu, v - pour_vu)):
            if state not in seen:
                seen.add(state); q.append(state)
    return sorted({u for u, v in seen} | {v for u, v in seen})
for A, B in ((6, 9), (5, 7)):
    print(f"jugs of {A} and {B} litres: one jug can hold exactly {measurable(A, B)} litres; gcd = {math.gcd(A, B)}")
```

```output
q   r  x    y
  240  1    0
   46  0    1
5  10  1   -5
4   6 -4   21
1   4  5  -26
1   2 -9   47
2   0 23 -120
gcd(240, 46) = 2 = 240 * -9 + 46 * 47 = 2
240x + 46y = 14: solutions [(-109, 569), (-86, 449), (-63, 329), (-40, 209), (-17, 89)], all valid: True
240x + 46y = 15 has a solution: False

coins 7 and 11: 30 amounts cannot be paid, the largest is 59;  ab - a - b = 59, (a-1)(b-1)/2 = 30
jugs of 6 and 9 litres: one jug can hold exactly [0, 3, 6, 9] litres; gcd = 3
jugs of 5 and 7 litres: one jug can hold exactly [0, 1, 2, 3, 4, 5, 6, 7] litres; gcd = 1
```

The table shows the extended algorithm at work. Each row's remainder is 240 times its x plus 46 times its y, and the last non-zero remainder, 2, comes out as 240 · (−9) + 46 · 47. Multiplying by 7 solves 240x + 46y = 14, and the printed solutions differ by steps of (23, −120), all of them valid. 240x + 46y = 15 has no solution at all, since the left side is always even. With coins of 7 and 11, 30 amounts cannot be paid, and the largest is 59. Both match the formulas: 7 · 11 − 7 − 11 = 59 and 6 · 10 / 2 = 30. Every amount from 60 on can be paid, because 60 to 66 can, and adding 7s covers everything after them. The jug puzzle has the same structure. Pouring between jugs of 6 and 9 litres can only ever produce multiples of gcd(6, 9) = 3, while jugs of 5 and 7, which share no factor, can measure every whole number of litres up to 7.

::: challenge The extended Euclidean algorithm [medium]
Write `extended_gcd(a, b)` returning a tuple `(g, x, y)` with g = gcd(a, b) and a·x + b·y = g, for non-negative integers a and b not both zero. Track the coefficients alongside the remainders as Euclid's algorithm runs.
```python starter
def extended_gcd(a, b):
    while b:
        a, b = b, a % b
    return a, 1, 0
```
```python solution
def extended_gcd(a, b):
    old_r, r, old_x, x, old_y, y = a, b, 1, 0, 0, 1
    while r:
        q = old_r // r
        old_r, r = r, old_r - q * r
        old_x, x = x, old_x - q * x
        old_y, y = y, old_y - q * y
    return old_r, old_x, old_y
```
```python test
import math as _math
import random as _random
_rng = _random.Random(9)
for _a, _b in [(240, 46), (17, 5), (0, 7), (7, 0), (1071, 462)] + [(_rng.randrange(1, 10**12), _rng.randrange(1, 10**12)) for _ in range(50)]:
    _g, _x, _y = extended_gcd(_a, _b)
    assert _g == _math.gcd(_a, _b), f"Wrong gcd for {_a}, {_b}."
    assert _a * _x + _b * _y == _g, f"Coefficients for {_a}, {_b} do not combine to the gcd."
"SUCCESS: You wrote the extended Euclidean algorithm."
```
Hint: keep the pairs (old_r, r), (old_x, x) and (old_y, y), and update all three with the same quotient q = old_r // r.
:::

## 2. How fast is Euclid's algorithm?

Every two steps of Euclid's algorithm at least halve the larger number, so the number of steps grows at most like the number of digits, not like the size of the numbers. The worst case is consecutive **Fibonacci numbers**, where every quotient is 1 and the numbers shrink as slowly as possible, by a factor of the golden ratio φ ≈ 1.618 per step. **Lamé's theorem** (1844), often called the first result in the analysis of algorithms, turns this into a bound: the number of steps is at most five times the number of decimal digits of the smaller number. On average it does much better. For random numbers up to N the average number of steps grows like (12 ln 2 / π²) ln N ≈ 0.843 ln N, plus a constant.

::: math
\[ \text{steps}(a, b) \le \log_\varphi b + 1 < 5 \times \text{digits}(b), \qquad \text{the smallest pair needing } k \text{ steps is } (F_{k+2}, F_{k+1}) \]
In code: find, by brute force over all pairs up to 400, the smallest pair needing k steps and compare it with Fibonacci numbers; check Lamé's bound on the worst cases; and measure the average number of steps for random pairs of 3 to 30 digits.
:::

Predict before running: on average, how many division steps does Euclid's algorithm take for two random 30-digit numbers?

```python type
def euclid_steps(a, b):
    steps = 0
    while b:
        a, b = b, a % b
        steps += 1
    return steps

smallest = {}
for a in range(1, 401):
    for b in range(1, a + 1):
        k = euclid_steps(a, b)
        if k not in smallest:
            smallest[k] = (a, b)
fib = [0, 1]
while len(fib) < 40:
    fib.append(fib[-1] + fib[-2])
print("smallest pair needing k steps:", smallest)
print("Fibonacci pairs (F(k+2), F(k+1)):", {k: (fib[k + 2], fib[k + 1]) for k in sorted(smallest)})
for k in (10, 20, 30):
    a, b = fib[k + 2], fib[k + 1]
    print(f"F({k + 2}) = {a}, F({k + 1}) = {b}: {euclid_steps(a, b)} steps; Lame bound 5 x {len(str(b))} digits = {5 * len(str(b))}")

rng = random.Random(1)
rows = []
for digits in (3, 6, 12, 20, 30):
    N = 10 ** digits
    steps = [euclid_steps(rng.randrange(1, N), rng.randrange(1, N)) for _ in range(20000)]
    rows.append({"digits": digits, "mean steps": round(float(np.mean(steps)), 2), "max seen": max(steps),
                 "0.843 ln N": round(12 * math.log(2) / math.pi ** 2 * math.log(N), 2), "Lame bound": 5 * digits})
table = pd.DataFrame(rows)
table["mean - 0.843 ln N"] = (table["mean steps"] - table["0.843 ln N"]).round(2)
print(table.to_string(index=False))
```

```output
smallest pair needing k steps: {1: (1, 1), 2: (3, 2), 3: (5, 3), 4: (8, 5), 5: (13, 8), 6: (21, 13), 7: (34, 21), 8: (55, 34), 9: (89, 55), 10: (144, 89), 11: (233, 144), 12: (377, 233)}
Fibonacci pairs (F(k+2), F(k+1)): {1: (2, 1), 2: (3, 2), 3: (5, 3), 4: (8, 5), 5: (13, 8), 6: (21, 13), 7: (34, 21), 8: (55, 34), 9: (89, 55), 10: (144, 89), 11: (233, 144), 12: (377, 233)}
F(12) = 144, F(11) = 89: 10 steps; Lame bound 5 x 2 digits = 10
F(22) = 17711, F(21) = 10946: 20 steps; Lame bound 5 x 5 digits = 25
F(32) = 2178309, F(31) = 1346269: 30 steps; Lame bound 5 x 7 digits = 35
 digits  mean steps  max seen  0.843 ln N  Lame bound  mean - 0.843 ln N
      3        5.89        13        5.82          15               0.07
      6       11.71        21       11.64          30               0.07
     12       23.37        38       23.29          60               0.08
     20       38.88        60       38.81         100               0.07
     30       58.27        82       58.22         150               0.05
```

The smallest pair needing each number of steps is a pair of consecutive Fibonacci numbers, every time from 2 steps to 12, the most found below 400 (a single step is trivial, and the smallest pair for it is (1, 1)). Each Fibonacci number is the previous one plus the one before, so every quotient is 1 and the remainders run down the Fibonacci sequence one at a time. Even these worst cases are fast: F(32) and F(31), with 7 digits, need 30 steps, within Lamé's bound of 35, and F(12) and F(11) meet the bound exactly, 10 steps for 2 digits. For random numbers the average is far below the bound. It grows by about 0.843 · ln 10 ≈ 1.94 steps per extra digit, and the gap between the mean and 0.843 ln N stays at about 0.07 from 3 digits to 30, so the formula describes the growth exactly. Two random 30-digit numbers need only about 58 steps on average, and the longest of 20,000 tries needed 82, far below Lamé's 150. This is why gcds of numbers with hundreds of digits, used constantly in cryptography, cost almost nothing.

## 3. Primes and the sieve of Eratosthenes

A **prime** is a number greater than 1 whose only divisors are 1 and itself. Euclid proved there are infinitely many, but how are they spread out? The **sieve of Eratosthenes** finds all primes up to n by crossing out the multiples of each prime in turn, starting from its square, since smaller multiples were already crossed out by smaller primes. It needs only about n ln ln n operations. The count of primes up to x, written π(x), is described by the **prime number theorem**, proved in 1896: π(x) ≈ x / ln x, so near x roughly one number in ln x is prime. The **logarithmic integral** Li(x) = ∫₂ˣ dt / ln t, which Gauss suggested as a teenager, is far more accurate. Finer patterns hide in the primes too. Odd primes are either 1 or 3 more than a multiple of 4, and the two kinds are equally common in the long run, but the 3s are almost always slightly ahead, **Chebyshev's bias**.

::: math
\[ \pi(x) \sim \frac{x}{\ln x}, \qquad \pi(x) \approx \operatorname{Li}(x) = \int_2^x \frac{dt}{\ln t}, \qquad \text{sieve cost} \approx n \ln \ln n \]
In code: sieve the primes up to 10⁷ with a NumPy array, compare π(x) with x / ln x and Li(x) at powers of 10, and run the race between primes of the form 4k + 1 and 4k + 3, finding the first point where the 4k + 1 primes lead.
:::

Predict before running: how many primes are there below ten million, and how far off is Li(x)?

```python type
def sieve(n):
    is_prime = np.ones(n + 1, dtype=bool)
    is_prime[:2] = False
    for p in range(2, int(n ** 0.5) + 1):
        if is_prime[p]:
            is_prime[p * p::p] = False
    return is_prime

N3 = 10 ** 7
is_prime = sieve(N3)
pi = np.cumsum(is_prime)
Li = lambda x: expi(math.log(x)) - expi(math.log(2))
rows = []
for k in range(1, 8):
    x = 10 ** k
    rows.append({"x": f"10^{k}", "pi(x)": int(pi[x]), "x / ln x": round(x / math.log(x)), "Li(x)": round(Li(x)),
                 "x/ln x error": f"{(x / math.log(x) - pi[x]) / pi[x]:+.2%}", "Li error": f"{(Li(x) - pi[x]) / pi[x]:+.4%}"})
print(pd.DataFrame(rows).to_string(index=False))

primes = np.flatnonzero(is_prime)
print(f"\nthe last few primes below 10^7: {primes[-4:].tolist()}; average gap there {np.diff(primes[-1000:]).mean():.1f}, ln(10^7) = {math.log(N3):.1f}")
one_mod4 = np.cumsum(is_prime & (np.arange(N3 + 1) % 4 == 1))
three_mod4 = np.cumsum(is_prime & (np.arange(N3 + 1) % 4 == 3))
lead = one_mod4 > three_mod4
print(f"primes 4k+1 up to 10^7: {one_mod4[-1]:,};  4k+3: {three_mod4[-1]:,}")
print(f"first x where the 4k+1 primes lead: {int(np.argmax(lead))};  share of x up to 10^7 where they lead: {lead.mean():.5%}")
```

```output
   x  pi(x)  x / ln x  Li(x) x/ln x error  Li error
10^1      4         4      5       +8.57% +28.0109%
10^2     25        22     29      -13.14% +16.3239%
10^3    168       145    177      -13.83%  +5.0979%
10^4   1229      1086   1245      -11.66%  +1.3094%
10^5   9592      8686   9629       -9.45%  +0.3833%
10^6  78498     72382  78627       -7.79%  +0.1637%
10^7 664579    620421 664917       -6.64%  +0.0509%

the last few primes below 10^7: [9999943, 9999971, 9999973, 9999991]; average gap there 16.5, ln(10^7) = 16.1
primes 4k+1 up to 10^7: 332,180;  4k+3: 332,398
first x where the 4k+1 primes lead: 26861;  share of x up to 10^7 where they lead: 0.03406%
```

There are 664,579 primes below ten million. The estimate x / ln x is too low by 6.6%, and its error shrinks only very slowly, while Li(x) is too high by 0.05%, 338 primes out of 664,579. Near ten million the average gap between primes is 16.5, close to ln(10⁷) ≈ 16.1, the density the prime number theorem predicts. The race between the two kinds of odd prime is close, with 332,180 primes of the form 4k + 1 against 332,398 of the form 4k + 3, but lopsided in time. The 4k + 1 primes first take the lead at 26,861, and over the whole range up to ten million they lead for only 0.034% of it. Chebyshev noticed this in 1853. The standard explanation involves the squares: every odd square is 1 more than a multiple of 4, and when the counting is done carefully, squares of primes take a little of the 4k + 1 share.

::: challenge Sieve of Eratosthenes [easy]
Write `primes_up_to(n)` returning the list of all primes ≤ n in increasing order, using the sieve of Eratosthenes: make a list of flags, and for each p from 2 while p·p ≤ n that is still marked prime, cross out p·p, p·p + p, ….
```python starter
def primes_up_to(n):
    return [k for k in range(2, n + 1) if k == 2 or k % 2 == 1]
```
```python solution
def primes_up_to(n):
    if n < 2:
        return []
    flags = [True] * (n + 1)
    flags[0] = flags[1] = False
    p = 2
    while p * p <= n:
        if flags[p]:
            for m in range(p * p, n + 1, p):
                flags[m] = False
        p += 1
    return [k for k in range(n + 1) if flags[k]]
```
```python test
assert primes_up_to(30) == [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], "The primes up to 30."
assert primes_up_to(1) == [] and primes_up_to(2) == [2], "Edge cases."
assert len(primes_up_to(100000)) == 9592, "There are 9,592 primes below 100,000."
"SUCCESS: You sieved the primes."
```
Hint: a composite number m ≤ n always has a prime factor p with p·p ≤ m, so crossing out multiples of those primes alone leaves only the primes.
:::

## 4. Unique factorisation and divisors

The **fundamental theorem of arithmetic** says every whole number greater than 1 is a product of primes in exactly one way, apart from order. Its key step is **Euclid's lemma**: if a prime divides ab, it divides a or b, which follows from Bézout's identity. Unique factorisation makes divisors countable. If n = p₁^{e₁} ⋯ p_k^{e_k}, a divisor chooses each exponent from 0 to eᵢ, so n has τ(n) = (e₁ + 1)⋯(e_k + 1) divisors, and their sum σ(n) is a product of geometric series. A **perfect number** equals the sum of its proper divisors, σ(n) = 2n, like 6 = 1 + 2 + 3. Euclid showed that 2^{p−1}(2^p − 1) is perfect whenever 2^p − 1 is prime, and Euler showed every even perfect number has that form. Whether an odd one exists is still unknown. Uniqueness is not automatic. In the system of numbers 1, 5, 9, 13, … (those 1 more than a multiple of 4), which is closed under multiplication, some numbers factorise into "primes" of that system in two different ways.

::: math
\[ n = \prod p_i^{e_i} \;\Rightarrow\; \tau(n) = \prod (e_i + 1), \quad \sigma(n) = \prod \frac{p_i^{e_i + 1} - 1}{p_i - 1}, \qquad \frac{1}{N}\sum_{n \le N} \tau(n) \approx \ln N + 2\gamma - 1 \]
In code: compute τ and σ for every n up to 200,000 by adding each d to its multiples, and check them against the formulas from factorisations; find the perfect numbers and the share of abundant numbers; compare the average number of divisors with ln N + 2γ − 1; and find the smallest number in 1, 5, 9, 13, … with two different factorisations.
:::

Predict before running: on average, how many divisors does a number up to 200,000 have?

```python type
def factorise(n):
    factors, p = {}, 2
    while p * p <= n:
        while n % p == 0:
            factors[p] = factors.get(p, 0) + 1
            n //= p
        p += 1 if p == 2 else 2
    if n > 1:
        factors[n] = factors.get(n, 0) + 1
    return factors

N4 = 200_000
tau = np.zeros(N4 + 1, dtype=np.int64)
sigma = np.zeros(N4 + 1, dtype=np.int64)
for d in range(1, N4 + 1):
    tau[d::d] += 1
    sigma[d::d] += d
rng4 = random.Random(5)
sample = [rng4.randrange(2, N4 + 1) for _ in range(2000)]
ok = all(tau[n] == math.prod(e + 1 for e in factorise(n).values()) and
         sigma[n] == math.prod((p ** (e + 1) - 1) // (p - 1) for p, e in factorise(n).items()) for n in sample)
print(f"tau and sigma from the sieve match the factorisation formulas on 2,000 random n: {ok}")
for n in (360, 5040, 83160):
    print(f"  {n} = {' x '.join(f'{p}^{e}' for p, e in factorise(n).items())}: tau = {tau[n]}, sigma = {sigma[n]}")
n_idx = np.arange(N4 + 1)
print("perfect numbers up to 200,000:", np.flatnonzero(sigma[1:] == 2 * n_idx[1:]) + 1,
      "  Euclid-Euler 2^(p-1)(2^p - 1):", [2 ** (p - 1) * (2 ** p - 1) for p in (2, 3, 5, 7)])
print(f"abundant numbers (sigma > 2n): {np.mean(sigma[1:] > 2 * n_idx[1:]):.2%} of numbers up to {N4:,}")
gamma = 0.5772156649
print(f"average number of divisors up to {N4:,}: {tau[1:].mean():.3f};  ln N + 2 gamma - 1 = {math.log(N4) + 2 * gamma - 1:.3f};  record holder {int(np.argmax(tau))} with {tau.max()} divisors")

hilbert = [n for n in range(5, 2000, 4)]
hilbert_primes = [n for n in hilbert if not any(n % d == 0 and (n // d) % 4 == 1 for d in range(5, int(n ** 0.5) + 1, 4))]
def factorisations(n, smallest=5):
    if n == 1:
        return [[]]
    out = []
    for p in hilbert_primes:
        if p > n:
            break
        if p >= smallest and n % p == 0:
            out += [[p] + rest for rest in factorisations(n // p, p)]
    return out
first_two = next(n for n in hilbert if len(factorisations(n)) > 1)
print(f"\nnumbers 1 mod 4: first 'primes' {hilbert_primes[:12]}")
print(f"smallest with two factorisations: {first_two} = {' = '.join(' x '.join(map(str, f)) for f in factorisations(first_two))}")
```

```output
tau and sigma from the sieve match the factorisation formulas on 2,000 random n: True
  360 = 2^3 x 3^2 x 5^1: tau = 24, sigma = 1170
  5040 = 2^4 x 3^2 x 5^1 x 7^1: tau = 60, sigma = 19344
  83160 = 2^3 x 3^3 x 5^1 x 7^1 x 11^1: tau = 128, sigma = 345600
perfect numbers up to 200,000: [   6   28  496 8128]   Euclid-Euler 2^(p-1)(2^p - 1): [6, 28, 496, 8128]
abundant numbers (sigma > 2n): 24.74% of numbers up to 200,000
average number of divisors up to 200,000: 12.361;  ln N + 2 gamma - 1 = 12.361;  record holder 166320 with 160 divisors

numbers 1 mod 4: first 'primes' [5, 9, 13, 17, 21, 29, 33, 37, 41, 49, 53, 57]
smallest with two factorisations: 441 = 9 x 49 = 21 x 21
```

The divisor counts and sums from the sieve agree with the factorisation formulas on every sample: 360 = 2³ · 3² · 5 has 4 · 3 · 2 = 24 divisors. The perfect numbers up to 200,000 are 6, 28, 496 and 8,128, exactly Euclid's formula for p = 2, 3, 5 and 7, the primes for which 2^p − 1 is prime. The next one, for p = 13, is 33,550,336. About a quarter of all numbers are abundant, with divisors summing to more than the number itself. The average number of divisors is only 12.36, matching ln N + 2γ − 1 = 12.361 to three decimal places, even though the record holder, 166,320, has 160. Most numbers have few divisors, and a rare few have very many. The last result shows what unique factorisation is worth. Among the numbers 1, 5, 9, 13, …, the number 441 factorises as 9 · 49 and as 21 · 21, and 9, 21 and 49 cannot be split further within that system. Euclid's lemma fails there: 21 divides 9 · 49 but divides neither 9 nor 49. In the ordinary integers it holds because of Bézout's identity, and so factorisation is unique.

## 5. Coprime pairs and 6/π²

Two numbers are **coprime** when their gcd is 1. How likely is it that two numbers picked at random are coprime? A prime p divides a random number with probability 1/p, so it divides both with probability 1/p², and divides at most one of them with probability 1 − 1/p². Treating different primes as independent, the probability that no prime divides both is the product of 1 − 1/p² over all primes. Euler showed that this product equals 1/ζ(2) = 6/π² ≈ 0.6079, connecting divisibility to π. The count can be made exact with the **Möbius function** μ, which is +1 or −1 for products of an even or odd number of distinct primes and 0 otherwise. Inclusion–exclusion over common divisors gives the number of coprime pairs up to N as Σ μ(d)⌊N/d⌋². Plotted on a grid, coprime pairs are the lattice points visible from the origin, not hidden behind a nearer point on the same line.

::: math
\[ P(\gcd(a, b) = 1) = \prod_p \left(1 - \frac{1}{p^2}\right) = \frac{1}{\zeta(2)} = \frac{6}{\pi^2}, \qquad \#\{a, b \le N : \gcd(a, b) = 1\} = \sum_{d \le N} \mu(d) \left\lfloor \frac{N}{d} \right\rfloor^2 \]
In code: count coprime pairs up to 300 by brute force and by the Möbius formula, then up to 10⁶ by the formula alone; compare with 6/π² and with the product over primes up to 1,000; and plot the visible lattice points of a 40 × 40 grid.
:::

Predict before running: what fraction of the 10¹² pairs of numbers up to a million are coprime, to four decimal places?

```python type
def mobius_up_to(n):
    mu = np.ones(n + 1, dtype=np.int64)
    is_p = np.ones(n + 1, dtype=bool)
    is_p[:2] = False
    for p in range(2, n + 1):
        if is_p[p]:
            is_p[p * p::p] = False
            mu[p::p] *= -1
            mu[p * p::p * p] = 0
    return mu

def coprime_pairs(N, mu):
    d = np.arange(1, N + 1)
    return int(np.sum(mu[1:N + 1] * (N // d) ** 2))

mu = mobius_up_to(10 ** 6)
print("mu(1..12):", mu[1:13].tolist())
brute = sum(math.gcd(a, b) == 1 for a in range(1, 301) for b in range(1, 301))
print(f"coprime pairs up to 300: brute force {brute:,}, Mobius formula {coprime_pairs(300, mu):,}")
for N in (10, 100, 10 ** 4, 10 ** 6):
    c = coprime_pairs(N, mu)
    print(f"N = {N:>9,}: {c:,} coprime pairs, fraction {c / N ** 2:.6f}")
small_primes = np.flatnonzero(sieve(1000))
print(f"6 / pi^2 = {6 / math.pi ** 2:.6f};  product of (1 - 1/p^2) over primes up to 1,000 = {math.prod(1 - 1 / p ** 2 for p in small_primes):.6f}")
rng5 = random.Random(8)
mc = sum(math.gcd(rng5.randrange(1, 10 ** 18), rng5.randrange(1, 10 ** 18)) == 1 for _ in range(100000))
print(f"100,000 random pairs of numbers up to 10^18: coprime fraction {mc / 100000:.4f}")

G = 40
pts = np.array([(a, b) for a in range(1, G + 1) for b in range(1, G + 1)])
visible = np.array([math.gcd(a, b) == 1 for a, b in pts])
fig, ax = plt.subplots(figsize=(5, 5))
ax.scatter(*pts[visible].T, s=6, color="tab:blue", label="coprime (visible from the origin)")
ax.scatter(*pts[~visible].T, s=6, color="lightgray", label="hidden behind a nearer point")
ax.plot([0, 40], [0, 30], color="tab:red", lw=0.8)
ax.set_title(f"{visible.mean():.1%} of a {G} x {G} grid is visible"); ax.legend(loc="upper left", fontsize=7)
plt.tight_layout(); plt.show()
```

```output
mu(1..12): [1, -1, -1, 0, -1, 1, -1, 0, 0, 1, -1, 0]
coprime pairs up to 300: brute force 54,795, Mobius formula 54,795
N =        10: 63 coprime pairs, fraction 0.630000
N =       100: 6,087 coprime pairs, fraction 0.608700
N =    10,000: 60,794,971 coprime pairs, fraction 0.607950
N = 1,000,000: 2,336,716,047 coprime pairs, fraction 0.002337
6 / pi^2 = 0.607927;  product of (1 - 1/p^2) over primes up to 1,000 = 0.608004
100,000 random pairs of numbers up to 10^18: coprime fraction 0.6065
```

The Möbius formula reproduces the brute-force count exactly and then reaches a million, where checking the 10¹² pairs one by one would be out of the question. The fraction of coprime pairs settles quickly towards 6/π² ≈ 0.607927: it is already within about 0.001 at N = 100 and agrees to about six decimal places at a million. The product over the primes up to 1,000 is just above 6/π², and adding more primes lowers it towards the limit, since every factor is less than 1. Random pairs of numbers up to 10¹⁸ are coprime 60.65% of the time, within the sampling error of about 0.15% for 100,000 pairs. In the picture the hidden points line up along rays: on the red line of slope 3/4, the points (4, 3), (8, 6), (12, 9), … all lie behind (4, 3), the first point on it. Only about three in five points are visible, and that is the same constant again, reached geometrically. The next lesson builds on remainders, the other half of the division algorithm: modular arithmetic.

## Reference: divisibility, primes and the Euclidean algorithm

- Extended Euclid gives gcd(a, b) = ax + by; ax + by = c is solvable iff gcd | c; solutions differ by (b/g, −a/g).
- Two coprime coins a, b: largest unpayable amount ab − a − b, with (a − 1)(b − 1)/2 unpayable amounts.
- Euclid's algorithm: worst case consecutive Fibonacci numbers; Lamé: steps < 5 × digits; average ≈ 0.843 ln N.
- Sieve of Eratosthenes in about n ln ln n operations; π(x) ~ x / ln x, Li(x) is far more accurate; Chebyshev's bias.
- Unique factorisation (via Euclid's lemma): τ(n) = ∏(eᵢ + 1); even perfect numbers are 2^{p−1}(2^p − 1).
- P(coprime) = 6/π²; coprime pairs up to N = Σ μ(d)⌊N/d⌋².

As a transfer task, pick two stamp or coin values you actually use, find by hand with the extended algorithm how to make their gcd from them, list the amounts you can never make exactly, and check your list against the formula ab − a − b. The next lesson is modular arithmetic.
