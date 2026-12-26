# Generating functions

A sequence a₀, a₁, a₂, … can be packed into a single function, A(x) = a₀ + a₁x + a₂x² + ⋯, its **generating function**. The variable x is just a peg to hang the terms on: the coefficient of xⁿ is the n-th term. The point is that operations on sequences become algebra on functions. Combining independent choices multiplies generating functions, a recurrence becomes an equation that can be solved for A(x), and partial fractions then give an exact formula. Herbert Wilf called a generating function "a clothesline on which we hang up a sequence of numbers for display". The counting lesson used one to add dice. This lesson shows how far the idea goes.

This lesson counts ways to make change and to split a number into parts, and proves Euler's surprising theorem about odd and distinct parts; turns recurrences into closed formulas with partial fractions; uses **probability generating functions** to get means and variances without summing series; meets **exponential generating functions** for counting arrangements; and reads off how fast a sequence grows from where its generating function blows up.

Prerequisites: [binomial coefficients and Pascal's triangle](#/notebook-lab?lesson=math-binomial-coefficients), [counting and probability](#/notebook-lab?lesson=math-counting-and-probability), [recurrences](#/notebook-lab?lesson=math-recurrences) and [rational functions](#/notebook-lab?lesson=math-rational-functions). Run the demos in order: the first one imports the libraries the rest use.

## 1. Making change and partitions

How many ways can 2 pounds (200 pence) be made from coins of 1, 2, 5, 10, 20, 50, 100 and 200 pence? Each coin contributes a factor 1 + x^c + x^{2c} + ⋯ = 1/(1 − x^c), because using it k times adds kc to the total. The number of ways to make n is the coefficient of xⁿ in the product of these factors. Multiplying power series truncated at x²⁰⁰ is a short loop, and it is exactly the dynamic programming solution in disguise. Allow every positive integer as a "coin" and the product ∏ 1/(1 − x^k) counts **partitions**, the ways to write n as a sum of positive integers ignoring order. Restricting the factors gives **Euler's theorem**: the partitions of n into distinct parts are exactly as many as the partitions into odd parts, because ∏(1 + x^k) = ∏ (1 − x^{2k})/(1 − x^k) = ∏ 1/(1 − x^{odd}).

::: math
\[ \sum_n c(n)\,x^n = \prod_{\text{coins } c}\frac{1}{1 - x^c}, \qquad \sum_n p(n)\,x^n = \prod_{k \ge 1}\frac{1}{1 - x^k}, \qquad \prod_{k \ge 1}(1 + x^k) = \prod_{k \text{ odd}}\frac{1}{1 - x^k} \]
In code: count the ways to make 200 pence by multiplying truncated series and check small amounts by brute force; compute the partition numbers up to 100; and check Euler's theorem by computing both generating functions and by listing the partitions of 10.
:::

Predict before running: how many ways are there to make 2 pounds from British coins?

```python type
import itertools
import math
import numpy as np
import pandas as pd
import sympy as sp
import matplotlib.pyplot as plt

def series_product(factors, N):
    """Multiply power series given as integer coefficient lists, keeping terms up to x^N."""
    result = [1] + [0] * N
    for f in factors:
        new = [0] * (N + 1)
        for i, a in enumerate(result):
            if a:
                for j, b in enumerate(f[: N + 1 - i]):
                    if b:
                        new[i + j] += a * b
        result = new
    return result

def geometric(step, N):                      # 1 + x^step + x^(2 step) + ... = 1/(1 - x^step)
    return [1 if i % step == 0 else 0 for i in range(N + 1)]

coins = [1, 2, 5, 10, 20, 50, 100, 200]
ways = series_product([geometric(c, 200) for c in coins], 200)
print(f"ways to make 200p: {ways[200]:,}")
brute = {n: sum(1 for combo in itertools.product(*[range(n // c + 1) for c in coins[:5]]) if sum(k * c for k, c in zip(combo, coins)) == n) for n in (10, 20, 30)}
print("brute force for small amounts:", brute, " series:", {n: ways[n] for n in brute})

N = 100
p = series_product([geometric(k, N) for k in range(1, N + 1)], N)
print("\npartition numbers p(0..12):", p[:13], f"... p(100) = {p[100]:,}")
distinct = series_product([[1] + [0] * (k - 1) + [1] for k in range(1, N + 1)], N)     # factors 1 + x^k
odd = series_product([geometric(k, N) for k in range(1, N + 1, 2)], N)
print("distinct-part counts equal odd-part counts up to 100:", distinct == odd, f"(both give {distinct[100]:,} for n = 100)")

def partitions(n, max_part=None):
    max_part = n if max_part is None else max_part
    if n == 0:
        yield ()
        return
    for k in range(min(n, max_part), 0, -1):
        for rest in partitions(n - k, k):
            yield (k,) + rest
all10 = list(partitions(10))
d10 = [q for q in all10 if len(set(q)) == len(q)]
o10 = [q for q in all10 if all(x % 2 for x in q)]
print(f"\nn = 10: {len(all10)} partitions; {len(d10)} into distinct parts, {len(o10)} into odd parts")
print("  distinct:", d10[:6], "...")
print("  odd:     ", o10[:6], "...")
```

```output
ways to make 200p: 73,682
brute force for small amounts: {10: 11, 20: 41, 30: 109}  series: {10: 11, 20: 41, 30: 109}

partition numbers p(0..12): [1, 1, 2, 3, 5, 7, 11, 15, 22, 30, 42, 56, 77] ... p(100) = 190,569,292
distinct-part counts equal odd-part counts up to 100: True (both give 444,793 for n = 100)

n = 10: 42 partitions; 10 into distinct parts, 10 into odd parts
  distinct: [(10,), (9, 1), (8, 2), (7, 3), (7, 2, 1), (6, 4)] ...
  odd:      [(9, 1), (7, 3), (7, 1, 1, 1), (5, 5), (5, 3, 1, 1), (5, 1, 1, 1, 1, 1)] ...
```

There are 73,682 ways to make 2 pounds, and the series product agrees with brute force for small amounts. Multiplying by the factor for one coin at a time is exactly the classic dynamic-programming table for coin change, so the generating function explains why that algorithm works. The partition numbers start 1, 1, 2, 3, 5, 7, 11, 15, 22, … and grow quickly: p(100) = 190,569,292. Euler's theorem holds at every n up to 100, and for n = 10 there are exactly 10 partitions into distinct parts and 10 into odd parts out of 42 in total. The lists themselves look nothing alike: 10 = 9 + 1 = 8 + 2 = … against 9 + 1 = 7 + 3 = 7 + 1 + 1 + 1 = …. The proof is pure algebra on generating functions, with a matching that was found only later. That is the typical way generating functions help: an identity that is hard to see in the objects becomes an easy identity between products.

::: challenge Counting change [medium]
Write `count_change(amount, coins)` returning the number of ways to make `amount` from unlimited coins of the given values (order ignored), by multiplying in the factor 1/(1 − x^c) for each coin: for each coin c, update a list of counts so that ways[n] += ways[n − c] for n from c upwards.
```python starter
def count_change(amount, coins):
    return sum(1 for c in coins if amount % c == 0)
```
```python solution
def count_change(amount, coins):
    ways = [1] + [0] * amount
    for c in coins:
        for n in range(c, amount + 1):
            ways[n] += ways[n - c]
    return ways[amount]
```
```python test
assert count_change(10, [1, 2, 5]) == 10, "Ten ways to make 10 from 1, 2 and 5."
assert count_change(200, [1, 2, 5, 10, 20, 50, 100, 200]) == 73682, "British coins for 2 pounds."
assert count_change(7, [2, 4]) == 0, "An odd amount from even coins is impossible."
assert count_change(0, [3]) == 1, "There is one way to make nothing."
"SUCCESS: You counted change with a generating function."
```
Hint: multiplying by 1/(1 − x^c) means each count also includes the ways that used one more coin c, which is ways[n − c] after it has been updated.
:::

## 2. Solving recurrences with partial fractions

The Fibonacci numbers satisfy Fₙ = Fₙ₋₁ + Fₙ₋₂ with F₀ = 0, F₁ = 1. Multiply the recurrence by xⁿ and sum over n ≥ 2: F(x) − x = x F(x) + x² F(x), so F(x) = x/(1 − x − x²). The denominator factors as (1 − φx)(1 − ψx), where φ and ψ are (1 ± √5)/2. Splitting into partial fractions gives F(x) = (1/√5)(1/(1 − φx) − 1/(1 − ψx)), and each term is a geometric series, so Fₙ = (φⁿ − ψⁿ)/√5, **Binet's formula**. The same method solves every linear recurrence with constant coefficients: its generating function is a ratio of polynomials, and partial fractions turn it into a sum of geometric-like terms. Repeated roots produce terms like n·rⁿ.

::: math
\[ F(x) = \frac{x}{1 - x - x^2} = \frac{1}{\sqrt5}\left(\frac{1}{1 - \varphi x} - \frac{1}{1 - \psi x}\right), \qquad F_n = \frac{\varphi^n - \psi^n}{\sqrt5} \]
In code: derive the Fibonacci generating function with SymPy, expand it as a series, split it into partial fractions and read off Binet's formula; then solve aₙ = 4aₙ₋₁ − 4aₙ₋₂ (a repeated root) the same way and check both formulas against the recurrences and against SymPy's rsolve.
:::

Predict before running: the recurrence aₙ = 4aₙ₋₁ − 4aₙ₋₂ with a₀ = 1, a₁ = 4 has characteristic root 2, twice. What is aₙ?

```python type
x = sp.symbols("x")
nn = sp.symbols("n", integer=True, nonnegative=True)
Fx = sp.symbols("F")
F_gf = sp.solve(sp.Eq(Fx - x, x * Fx + x**2 * Fx), Fx)[0]
print("F(x) =", F_gf)
print("series:", sp.series(F_gf, x, 0, 12).removeO())
pf = sp.apart(F_gf, x, extension=sp.sqrt(5))          # allow sqrt(5) so the denominator can split into linear factors
print("partial fractions:", pf)
phi, psi = (1 + sp.sqrt(5)) / 2, (1 - sp.sqrt(5)) / 2
binet = (phi**nn - psi**nn) / sp.sqrt(5)
fib = [0, 1]
for _ in range(40):
    fib.append(fib[-1] + fib[-2])
print("Binet matches the recurrence for n = 0..40:", all(sp.nsimplify(sp.expand(binet.subs(nn, k))) == fib[k] for k in range(0, 41, 5)))
print(f"F_40 = {fib[40]:,};  phi^40 / sqrt(5) = {float(phi**40 / sp.sqrt(5)):,.4f}")

A_gf = sp.factor((1 + 4 * x - 4 * x) / (1 - 4 * x + 4 * x**2))     # a0 = 1, a1 = 4: numerator a0 + (a1 - 4 a0) x
print("\na_n = 4a_{n-1} - 4a_{n-2}: A(x) =", A_gf, "=", sp.apart(A_gf, x))
coeffs = sp.Poly(sp.series(A_gf, x, 0, 10).removeO(), x).all_coeffs()[::-1]
print("coefficients:", coeffs, " (n + 1) 2^n:", [(k + 1) * 2**k for k in range(10)])
a = sp.Function("a")
print("rsolve:", sp.rsolve(a(nn) - 4 * a(nn - 1) + 4 * a(nn - 2), a(nn), {a(0): 1, a(1): 4}))
```

```output
F(x) = -x/(x**2 + x - 1)
series: 89*x**11 + 55*x**10 + 34*x**9 + 21*x**8 + 13*x**7 + 8*x**6 + 5*x**5 + 3*x**4 + 2*x**3 + x**2 + x
partial fractions: (-5 + sqrt(5))/(5*(2*x - sqrt(5) + 1)) - (sqrt(5) + 5)/(5*(2*x + 1 + sqrt(5)))
Binet matches the recurrence for n = 0..40: True
F_40 = 102,334,155;  phi^40 / sqrt(5) = 102,334,155.0000

a_n = 4a_{n-1} - 4a_{n-2}: A(x) = (2*x - 1)**(-2) = (2*x - 1)**(-2)
coefficients: [1, 4, 12, 32, 80, 192, 448, 1024, 2304, 5120]  (n + 1) 2^n: [1, 4, 12, 32, 80, 192, 448, 1024, 2304, 5120]
rsolve: 2**n + 2*2**(n - 1)*n
```

SymPy solves the generating-function equation to F(x) = x/(1 − x − x²) (written with the opposite sign), and its series begins with the Fibonacci numbers, so the function really does carry the sequence. The partial fractions have denominators that vanish at x = 1/φ ≈ 0.618 and x = 1/ψ ≈ −1.618, so each piece is a geometric series in φx or ψx, and Binet's formula matches the recurrence exactly. Since |ψ| < 1, the ψⁿ term fades and Fₙ is simply the integer nearest φⁿ/√5: F₄₀ = 102,334,155, and φ⁴⁰/√5 differs from it by less than 10⁻⁸. For the recurrence with a repeated root, the generating function is 1/(1 − 2x)², whose series coefficients are (n + 1)2ⁿ. The square in the denominator is what produces the factor n + 1, the general rule that a root repeated m times gives terms n^{m−1}rⁿ. SymPy's rsolve finds the same answer. Generating functions make the characteristic-root method of the recurrences lesson a consequence instead of a recipe.

## 3. Probability generating functions

For a random variable X taking values 0, 1, 2, …, the **probability generating function** is G(s) = Σ P(X = k)sᵏ = E[s^X]. It packs the whole distribution, and its derivatives at s = 1 give the moments with no series to sum: E[X] = G′(1) and Var X = G″(1) + G′(1) − G′(1)². The sum of independent variables has the product of their generating functions, which is why dice add by multiplying polynomials. A geometric waiting time, the number of trials until the first success with probability p, has G(s) = ps/(1 − (1 − p)s). Waiting for r successes is a sum of r independent geometric waits, so its generating function is the r-th power, and its mean and variance follow by differentiation.

::: math
\[ G(s) = \mathbb E[s^X], \quad \mathbb E X = G'(1), \quad \operatorname{Var}X = G''(1) + G'(1) - G'(1)^2, \qquad G_{\text{geom}}(s) = \frac{ps}{1 - (1-p)s}, \quad G_{X+Y} = G_X G_Y \]
In code: compute the mean and variance of the number of rolls until a double six (p = 1/36) and until three double sixes from the generating functions with SymPy; check them against 20,000 simulations; and find the exact probability that the first double six takes more than 50 rolls.
:::

Predict before running: on average, how many rolls of two dice does it take to get three double sixes?

```python type
s = sp.symbols("s")
pr = sp.Rational(1, 36)
G1 = pr * s / (1 - (1 - pr) * s)
G3 = G1**3
for name, G in (("first double six", G1), ("three double sixes", G3)):
    mean = sp.diff(G, s).subs(s, 1)
    var = sp.simplify(sp.diff(G, s, 2).subs(s, 1) + mean - mean**2)
    print(f"{name}: mean {mean} = {float(mean):.1f}, variance {var} = {float(var):.1f}, sd {math.sqrt(float(var)):.1f}")

rng = np.random.default_rng(10)
waits1 = rng.geometric(1 / 36, size=20_000)
waits3 = rng.geometric(1 / 36, size=(20_000, 3)).sum(axis=1)
print(f"simulated: first double six mean {waits1.mean():.1f} (sd {waits1.std():.1f}); three double sixes mean {waits3.mean():.1f} (sd {waits3.std():.1f})")
tail = sum(sp.series(G1, s, 0, 51).removeO().coeff(s, k) for k in range(1, 51))
print(f"P(first double six takes more than 50 rolls) = 1 - sum of first 50 coefficients = {float(1 - tail):.4f}  (closed form (35/36)^50 = {(35 / 36) ** 50:.4f})")
```

```output
first double six: mean 36 = 36.0, variance 1260 = 1260.0, sd 35.5
three double sixes: mean 108 = 108.0, variance 3780 = 3780.0, sd 61.5
simulated: first double six mean 36.0 (sd 35.6); three double sixes mean 107.9 (sd 61.7)
P(first double six takes more than 50 rolls) = 1 - sum of first 50 coefficients = 0.2445  (closed form (35/36)^50 = 0.2445)
```

Differentiating the generating function gives the mean wait for a double six as 36 rolls, with variance 1,260, a standard deviation of about 35.5: waiting times for rare events are almost as variable as they are long. For three double sixes, the generating function is just the cube, and the same two derivatives give a mean of 108 and a variance three times as large, without writing down the distribution of the total wait. The 20,000 simulated players agree with both. The probability that the first double six takes more than 50 rolls is the sum of all coefficients beyond s⁵⁰, which equals (35/36)⁵⁰ ≈ 0.245, so a quarter of players are still waiting after 50 rolls. Generating functions shine here because the hard part, adding up an infinite series for the mean, is replaced by differentiating a simple closed form.

## 4. Exponential generating functions

For counting arrangements of labelled objects, where order or identity matters, the natural tool is the **exponential generating function** Σ aₙxⁿ/n!. Its product rule matches the way labelled structures combine: splitting n labels between two structures, in C(n, k) ways, is exactly what multiplying two exponential generating functions does. The simplest examples are permutations, with Σ n!xⁿ/n! = 1/(1 − x), and sets, with eˣ. Derangements are permutations with no fixed points, and every permutation is a set of fixed points together with a derangement of the rest, so eˣ·D(x) = 1/(1 − x), giving D(x) = e⁻ˣ/(1 − x). Set partitions are sets of non-empty blocks, so their exponential generating function is e^{eˣ − 1}, whose coefficients times n! are the Bell numbers.

::: math
\[ \sum_n D_n\frac{x^n}{n!} = \frac{e^{-x}}{1 - x}, \qquad \sum_n B_n\frac{x^n}{n!} = e^{e^x - 1}, \qquad \sum_n I_n\frac{x^n}{n!} = e^{x + x^2/2} \;(\text{involutions}) \]
In code: expand e⁻ˣ/(1 − x), e^{eˣ − 1} and e^{x + x²/2} with SymPy, multiply the coefficients by n!, and compare with derangement numbers, Bell numbers and counts of involutions (permutations that are their own inverse) found by brute force over permutations.
:::

Predict before running: an involution swaps some pairs and fixes the rest. How many involutions of 6 elements are there?

```python type
def egf_coeffs(expr, n_terms):
    ser = sp.series(expr, x, 0, n_terms).removeO()
    return [sp.factorial(k) * ser.coeff(x, k) for k in range(n_terms)]

der = egf_coeffs(sp.exp(-x) / (1 - x), 9)
bell = egf_coeffs(sp.exp(sp.exp(x) - 1), 9)
invol = egf_coeffs(sp.exp(x + x**2 / 2), 9)
rows = []
for n in range(9):
    perms = list(itertools.permutations(range(n)))
    brute_der = sum(all(pm[i] != i for i in range(n)) for pm in perms)
    brute_inv = sum(all(pm[pm[i]] == i for i in range(n)) for pm in perms)
    rows.append({"n": n, "derangements (EGF)": int(der[n]), "brute": brute_der, "Bell (EGF)": int(bell[n]),
                 "involutions (EGF)": int(invol[n]), "brute ": brute_inv})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
 n  derangements (EGF)  brute  Bell (EGF)  involutions (EGF)  brute
 0                   1      1           1                  1       1
 1                   0      0           1                  1       1
 2                   1      1           2                  2       2
 3                   2      2           5                  4       4
 4                   9      9          15                 10      10
 5                  44     44          52                 26      26
 6                 265    265         203                 76      76
 7                1854   1854         877                232     232
 8               14833  14833        4140                764     764
```

Each exponential generating function reproduces its counting sequence exactly. e⁻ˣ/(1 − x) gives the derangement numbers 1, 0, 1, 2, 9, 44, 265, …, matching brute force over permutations. e^{eˣ − 1} gives the Bell numbers 1, 1, 2, 5, 15, 52, 203, …, the counts of equivalence relations from the relations lesson. e^{x + x²/2} counts involutions, and there are 76 of 6 elements. The structure of each formula mirrors the structure of the objects: an involution is a set of cycles of length 1 (contributing x) or 2 (contributing x²/2), and the exponential of their sum builds all such sets. The 1/n! in the definition is what makes labelled pieces combine correctly, so the choice between ordinary and exponential generating functions is the choice between unlabelled and labelled counting.

::: challenge Multiplying truncated series [easy]
Write `series_mul(a, b, N)` returning the coefficient list (length N + 1) of the product of two power series given by coefficient lists a and b, keeping terms up to x^N. The coefficient of xⁿ is the sum of a[i]·b[n − i].
```python starter
def series_mul(a, b, N):
    return [a[i] * b[i] if i < len(a) and i < len(b) else 0 for i in range(N + 1)]
```
```python solution
def series_mul(a, b, N):
    out = [0] * (N + 1)
    for i, ai in enumerate(a[: N + 1]):
        for j, bj in enumerate(b[: N + 1 - i]):
            out[i + j] += ai * bj
    return out
```
```python test
assert series_mul([1, 1], [1, 1], 2) == [1, 2, 1], "(1 + x)^2."
assert series_mul([1, 1, 1, 1], [1, -1], 3) == [1, 0, 0, 0], "(1 + x + x^2 + x^3)(1 - x) = 1 - x^4, truncated."
assert series_mul([1] * 6, [1] * 6, 5) == [1, 2, 3, 4, 5, 6], "1/(1 - x)^2 has coefficients n + 1."
"SUCCESS: You multiplied power series."
```
Hint: every pair of terms aᵢxⁱ and bⱼxʲ contributes aᵢbⱼ to the coefficient of x^{i+j}; skip pairs with i + j > N.
:::

## 5. Growth from singularities

How fast does a sequence grow? Its generating function knows. A power series converges up to its nearest singularity ρ, the closest point where the function blows up, and the coefficients then grow roughly like (1/ρ)ⁿ. For a rational generating function the singularities are the roots of the denominator, and the smallest one dominates: Fibonacci's x/(1 − x − x²) has its nearest root at 1/φ ≈ 0.618, so Fₙ grows like φⁿ. The type of singularity sets the correction factor. A simple pole gives a pure exponential. The Catalan generating function (1 − √(1 − 4x))/(2x) has a square-root singularity at 1/4, which gives 4ⁿn^{−3/2}. The partition generating function blows up at every root of unity at once, at x = 1, and its coefficients grow more slowly than any exponential, by the Hardy–Ramanujan formula p(n) ≈ e^{π√(2n/3)}/(4n√3).

::: math
\[ a_n \approx C\rho^{-n} n^{\alpha - 1} \text{ for a singularity } (1 - x/\rho)^{-\alpha}, \qquad p(n) \approx \frac{1}{4n\sqrt3}\exp\left(\pi\sqrt{\frac{2n}{3}}\right) \]
In code: find the smallest root of the Fibonacci denominator and compare Fₙ₊₁/Fₙ with 1/ρ; check the Catalan generating function's series and its 4ⁿn^{−3/2}/√π growth; and compare the exact partition numbers with the Hardy–Ramanujan formula for n up to 1000.
:::

Predict before running: how accurate is the Hardy–Ramanujan formula for p(1000), which has 32 digits?

```python type
roots = sp.solve(1 - x - x**2, x)
rho = min(roots, key=lambda r: abs(float(r)))
print(f"Fibonacci: smallest root of 1 - x - x^2 is {float(rho):.6f}; 1/rho = {float(1 / rho):.6f}; F_41/F_40 = {fib[41] / fib[40]:.6f}")

cat_gf = (1 - sp.sqrt(1 - 4 * x)) / (2 * x)
cat_series = sp.series(cat_gf, x, 0, 12).removeO()
print("Catalan GF series:", [cat_series.coeff(x, k) for k in range(12)])
for n_ in (10, 100, 1000):
    exact = math.comb(2 * n_, n_) // (n_ + 1)
    approx_log = n_ * math.log(4) - 1.5 * math.log(n_) - 0.5 * math.log(math.pi)
    print(f"   C_{n_}: exact / (4^n n^-1.5 / sqrt(pi)) = {math.exp(math.log(exact) - approx_log):.5f}")

P = [1] + [0] * 1000
for k in range(1, 1001):
    for m in range(k, 1001):
        P[m] += P[m - k]                       # multiply by 1/(1 - x^k)
rows = []
for n_ in (10, 50, 100, 500, 1000):
    hr = math.exp(math.pi * math.sqrt(2 * n_ / 3)) / (4 * n_ * math.sqrt(3))
    rows.append({"n": n_, "p(n)": f"{P[n_]:.6e}" if P[n_] > 1e6 else P[n_], "Hardy-Ramanujan": f"{hr:.6e}", "ratio HR / p(n)": round(hr / P[n_], 4)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
Fibonacci: smallest root of 1 - x - x^2 is 0.618034; 1/rho = 1.618034; F_41/F_40 = 1.618034
Catalan GF series: [1, 1, 2, 5, 14, 42, 132, 429, 1430, 4862, 16796, 58786]
   C_10: exact / (4^n n^-1.5 / sqrt(pi)) = 0.89780
   C_100: exact / (4^n n^-1.5 / sqrt(pi)) = 0.98886
   C_1000: exact / (4^n n^-1.5 / sqrt(pi)) = 0.99888
   n         p(n) Hardy-Ramanujan  ratio HR / p(n)
  10           42    4.810431e+01           1.1453
  50       204226    2.175905e+05           1.0654
 100 1.905693e+08    1.992809e+08           1.0457
 500 2.300165e+21    2.346387e+21           1.0201
1000 2.406147e+31    2.440200e+31           1.0142
```

The nearest singularity of the Fibonacci generating function is at 0.618034 = 1/φ, and the ratio of consecutive Fibonacci numbers matches 1/ρ = φ to six decimals: growth rate is the reciprocal of the radius of convergence. The Catalan generating function's series gives 1, 1, 2, 5, 14, 42, …, and the exact numbers divided by 4ⁿn^{−3/2}/√π approach 1, slowly, like 1 − 9/(8n): the square-root singularity at 1/4 explains both the 4ⁿ and the n^{−3/2}. The Hardy–Ramanujan formula overestimates p(10) by about 15% but improves steadily, to about 5% at n = 100 and under 2% for p(1000), a 32-digit number estimated from a one-line formula. Ramanujan and Hardy later refined it into an exact series, and Rademacher made it converge, so p(n) can be computed exactly from its singularities alone. The next lesson moves from counting to structure: graphs, their degrees, paths and trees.

## Reference: generating functions

- A(x) = Σ aₙxⁿ; independent choices multiply; coin change and partitions are products of 1/(1 − x^c); distinct parts ↔ odd parts (Euler).
- Recurrences: multiply by xⁿ and sum, solve for A(x), use partial fractions; Fibonacci → Binet; repeated root → n·rⁿ.
- PGF G(s) = E[s^X]: E X = G′(1), Var X = G″(1) + G′(1) − G′(1)²; sums of independent variables multiply.
- EGF Σ aₙxⁿ/n! for labelled objects: derangements e⁻ˣ/(1 − x), Bell numbers e^{eˣ − 1}, involutions e^{x + x²/2}.
- Growth: aₙ ≈ ρ⁻ⁿ times a power set by the singularity type; Catalan 4ⁿn^{−3/2}/√π; partitions e^{π√(2n/3)}/(4n√3).

As a transfer task, find the generating function for the number of ways to tile a 2 × n strip with 1 × 2 dominoes and 2 × 2 squares, derive a closed formula with partial fractions, check it by brute-force tiling for n ≤ 10, and read off the growth rate from the nearest singularity. The next lesson is graph theory: degrees, paths and trees.
