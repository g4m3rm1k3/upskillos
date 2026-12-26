# The rules of probability

For three centuries probability was a collection of clever arguments about dice, cards and insurance, without agreed foundations. In 1933 Andrey Kolmogorov reduced it to three rules: probabilities are never negative, the probability of the whole sample space is 1, and the probabilities of events that cannot happen together add up. Everything else, from the complement rule to the central limit theorem, follows from these three **axioms**. They are deliberately silent about what probability *means*, long-run frequency or degree of belief, which is why both camps can use them.

[Sample spaces and events](#/notebook-lab?lesson=math-sample-spaces-and-events) built the objects that probabilities are assigned to. This lesson states the axioms and derives the everyday rules from them, then puts the rules to work: the complement rule cracks the birthday problem, inclusion–exclusion solves the old puzzle of returning hats at random, the union bound explains why testing many hypotheses at once produces false discoveries, and a betting argument shows that anyone whose probabilities break the rules can be made to lose money for certain.

Prerequisites: [sample spaces and events](#/notebook-lab?lesson=math-sample-spaces-and-events), [counting possibilities](#/notebook-lab?lesson=math-counting-possibilities) and [exponential change](#/notebook-lab?lesson=math-exponential-change). Run the demos in order: the first one imports the libraries the rest use.

## 1. Three axioms and what follows

Kolmogorov's axioms say: (1) P(A) ≥ 0 for every event A; (2) P(Ω) = 1; (3) if A₁, A₂, … are disjoint, P(A₁ ∪ A₂ ∪ …) = P(A₁) + P(A₂) + …. From these alone come the rules used every day. Since A and Aᶜ are disjoint and together make Ω, P(A) + P(Aᶜ) = 1: the **complement rule**. Taking A = Ω gives P(∅) = 0. If A ⊆ B, then B is A plus the disjoint piece B − A, so P(A) ≤ P(B): **monotonicity**, which with axiom 2 gives P(A) ≤ 1. Splitting A ∪ B into disjoint pieces gives inclusion–exclusion.

None of these rules needs equally likely outcomes. The demo assigns probabilities to a loaded die, where a six comes up 30% of the time, represents a probability as a dictionary from outcomes to numbers, checks the axioms, and verifies each derived rule on many randomly chosen events. Any assignment satisfying the axioms is a legitimate probability, whether or not it describes a real die.

::: math
\[ P(A) \ge 0, \quad P(\Omega) = 1, \quad P\Big(\bigcup_i A_i\Big) = \sum_i P(A_i) \text{ (disjoint)} \;\Rightarrow\; P(A^c) = 1 - P(A),\ A \subseteq B \Rightarrow P(A) \le P(B),\ P(A \cup B) = P(A) + P(B) - P(A \cap B) \]
In code: define a loaded die, check the axioms, then test the complement rule, monotonicity and inclusion–exclusion on 1,000 random pairs of events, reporting the largest violation.
:::

Predict before running: for the loaded die with P(6) = 0.3 and the other faces equally likely, what is P(odd)?

```python type
import math
import itertools
from fractions import Fraction
import numpy as np
import matplotlib.pyplot as plt

die = {1: 0.14, 2: 0.14, 3: 0.14, 4: 0.14, 5: 0.14, 6: 0.30}
omega = set(die)
P = lambda event: sum(die[w] for w in event)
print(f"axioms: all P(w) >= 0: {min(die.values()) >= 0}; P(Omega) = {P(omega):.10f}")
print(f"P(odd) = {P({1, 3, 5}):.2f}, P(even) = {P({2, 4, 6}):.2f}, P(at least 5) = {P({5, 6}):.2f}")
rng = np.random.default_rng(2)
worst = {"complement": 0.0, "monotone": 0.0, "incl-excl": 0.0}
for _ in range(1000):
    A = {w for w in omega if rng.random() < 0.5}
    B = {w for w in omega if rng.random() < 0.5}
    worst["complement"] = max(worst["complement"], abs(P(A) + P(omega - A) - 1))
    worst["monotone"] = max(worst["monotone"], P(A & B) - P(A))
    worst["incl-excl"] = max(worst["incl-excl"], abs(P(A | B) - (P(A) + P(B) - P(A & B))))
print("largest violations over 1,000 random event pairs:", {k: f"{v:.1e}" for k, v in worst.items()})
```

```output
axioms: all P(w) >= 0: True; P(Omega) = 1.0000000000
P(odd) = 0.42, P(even) = 0.58, P(at least 5) = 0.44
largest violations over 1,000 random event pairs: {'complement': '0.0e+00', 'monotone': '0.0e+00', 'incl-excl': '2.2e-16'}
```

The axioms hold: every probability is non-negative and they total 1. P(odd) is 0.42 and P(even) is 0.58, so with this die even numbers are more likely, but each is still exactly 1 minus the other. Over a thousand random pairs of events, the complement rule and inclusion–exclusion hold to rounding error (around 10⁻¹⁶), and P(A ∩ B) never exceeds P(A): the derived rules follow from the axioms for any assignment, not just fair dice.

## 2. The complement rule and the birthday problem

How many people must be in a room for it to be more likely than not that two share a birthday? Computing P(some pair shares) directly means handling every way pairs can match, and triples, and so on. The complement is easy: P(all birthdays different) is a product, (365/365)(364/365)(363/365)…, since each new person must avoid all the birthdays already taken. Then P(some match) = 1 − P(all different).

The answer, 23 people, surprises almost everyone, because intuition compares each person with oneself (365 possible matches) instead of counting pairs: 23 people form 253 pairs. A useful approximation follows from 1 − x ≈ e^{−x}: P(all different) ≈ e^{−n(n−1)/(2·365)}, so a match becomes likely once n(n − 1)/2 is about 365 ln 2 ≈ 253. The same calculation, called the **birthday bound**, decides how long a computer's random identifiers or a cryptographic hash must be before collisions become likely.

::: math
\[ P(\text{all different}) = \prod_{k=0}^{n-1}\frac{365 - k}{365} \approx \exp\Big(-\frac{n(n-1)}{2\cdot365}\Big), \qquad P(\text{some match}) = 1 - P(\text{all different}) \]
In code: compute the exact probability of a shared birthday for several group sizes, compare with the exponential approximation and with 20,000 simulated groups, and find the smallest group with probability above 1/2.
:::

Predict before running: in a group of 50, what is the probability of a shared birthday?

```python type
def p_match(n, days=365):
    p_diff = 1.0
    for k in range(n):
        p_diff *= (days - k) / days
    return 1 - p_diff
for n in (10, 23, 30, 50, 70):
    groups = rng.integers(0, 365, size=(20_000, n))
    sim = np.mean([len(set(g)) < n for g in groups])
    print(f"n = {n:2d}: exact {p_match(n):.4f}, approximation {1 - math.exp(-n * (n - 1) / 730):.4f}, simulation (20,000 groups) {sim:.4f}")
print("smallest group with P > 1/2:", next(n for n in range(1, 100) if p_match(n) > 0.5))
```

```output
n = 10: exact 0.1169, approximation 0.1160, simulation (20,000 groups) 0.1176
n = 23: exact 0.5073, approximation 0.5000, simulation (20,000 groups) 0.5111
n = 30: exact 0.7063, approximation 0.6963, simulation (20,000 groups) 0.7077
n = 50: exact 0.9704, approximation 0.9651, simulation (20,000 groups) 0.9721
n = 70: exact 0.9992, approximation 0.9987, simulation (20,000 groups) 0.9992
smallest group with P > 1/2: 23
```

With 23 people the chance of a shared birthday is 0.5073, just over a half; with 50 it is about 0.970 and with 70 over 0.999. The exponential approximation is within about 0.01 throughout, slightly low for large groups, and the simulations agree with the exact values to about two decimals. The complement turned a tangle of overlapping cases into one product.

::: challenge Shared birthdays [easy]
Write `birthday(n, days=365)` returning the exact probability that at least two of n people share a birthday, assuming all days equally likely. Return 1.0 if n > days.
```python starter
def birthday(n, days=365):
    return n / days
```
```python solution
def birthday(n, days=365):
    if n > days:
        return 1.0
    p_diff = 1.0
    for k in range(n):
        p_diff *= (days - k) / days
    return 1 - p_diff
```
```python test
assert abs(birthday(23) - 0.507297) < 1e-6, "23 people: just over a half."
assert birthday(1) == 0.0 and birthday(366) == 1.0, "One person cannot match; 366 people must."
assert abs(birthday(2, days=6) - 1 / 6) < 1e-12, "Two dice match with probability 1/6."
"SUCCESS: You solved the birthday problem with the complement rule."
```
Hint: Multiply the chances that each new person avoids the birthdays already taken, (days − k)/days, then subtract from 1.
:::

## 3. Inclusion–exclusion and the hat-check problem

At a party, n guests leave their hats and the hats are handed back at random. What is the probability that nobody gets their own hat? Let Aᵢ be the event that guest i gets their own hat. We want 1 − P(A₁ ∪ … ∪ Aₙ), and **inclusion–exclusion** for n events computes the union: add the probabilities of single events, subtract those of pairs, add those of triples, and so on, alternating. Any k particular guests all get their own hats with probability (n − k)!/n!, and there are C(n, k) ways to choose them, so the k-th term is 1/k!.

That gives P(nobody) = 1 − 1 + 1/2! − 1/3! + … ± 1/n!, the first terms of the series for e^{−1}. Remarkably, the answer barely depends on n: with 5 guests or 5,000 it is about 0.3679. Arrangements with no item in its own place are called **derangements**, and they appear in shuffling, in testing whether a "random" assignment really is random, and in the classic Secret Santa draw, where a derangement is exactly what is needed.

::: math
\[ P\Big(\bigcup_{i=1}^n A_i\Big) = \sum_{k=1}^n (-1)^{k+1}\binom nk\frac{(n-k)!}{n!} = \sum_{k=1}^n \frac{(-1)^{k+1}}{k!}, \qquad P(\text{no match}) = \sum_{k=0}^n \frac{(-1)^k}{k!} \to e^{-1} \]
In code: compute P(no guest gets their own hat) by inclusion–exclusion for n = 2 to 10, check small cases by listing every permutation, and simulate 100,000 random handouts for 20 guests.
:::

Predict before running: with 3 guests, of the 6 possible handouts, how many give nobody their own hat?

```python type
def no_match_ie(n):
    return sum((-1) ** k / math.factorial(k) for k in range(n + 1))
for n in range(2, 11):
    line = f"n = {n:2d}: inclusion-exclusion {no_match_ie(n):.6f}"
    if n <= 7:
        perms = list(itertools.permutations(range(n)))
        count = sum(all(p[i] != i for i in range(n)) for p in perms)
        line += f"; by listing {count}/{len(perms)} = {count / len(perms):.6f}"
    print(line)
hands = np.argsort(rng.random((100_000, 20)), axis=1)
print(f"simulation, 20 guests: {np.mean((hands != np.arange(20)).all(axis=1)):.4f}; 1/e = {math.exp(-1):.6f}")
```

```output
n =  2: inclusion-exclusion 0.500000; by listing 1/2 = 0.500000
n =  3: inclusion-exclusion 0.333333; by listing 2/6 = 0.333333
n =  4: inclusion-exclusion 0.375000; by listing 9/24 = 0.375000
n =  5: inclusion-exclusion 0.366667; by listing 44/120 = 0.366667
n =  6: inclusion-exclusion 0.368056; by listing 265/720 = 0.368056
n =  7: inclusion-exclusion 0.367857; by listing 1854/5040 = 0.367857
n =  8: inclusion-exclusion 0.367882
n =  9: inclusion-exclusion 0.367879
n = 10: inclusion-exclusion 0.367879
simulation, 20 guests: 0.3671; 1/e = 0.367879
```

With 2 guests the probability is 1/2, with 3 it is 2/6 = 1/3 (only the two cyclic handouts work), and from about 6 guests onwards it is 0.3679 to four decimals, 1/e. Listing all permutations confirms the formula for up to 7 guests, and 100,000 simulated handouts to 20 guests give about 0.368. Inclusion–exclusion turns an awkward union of overlapping events into an alternating sum.

::: challenge Derangements [medium]
Write `no_match_probability(n)` returning, as a `Fraction`, the exact probability that a random permutation of n items leaves no item in its original place, using the inclusion–exclusion sum.
```python starter
def no_match_probability(n):
    return Fraction(1, n)
```
```python solution
def no_match_probability(n):
    return sum(Fraction((-1) ** k, math.factorial(k)) for k in range(n + 1))
```
```python test
assert no_match_probability(3) == Fraction(1, 3) and no_match_probability(4) == Fraction(9, 24), "3 guests: 2 of 6; 4 guests: 9 of 24."
_n = 6
_count = sum(all(p[i] != i for i in range(_n)) for p in itertools.permutations(range(_n)))
assert no_match_probability(_n) == Fraction(_count, math.factorial(_n)), "Agrees with listing all 720 permutations of 6."
assert abs(float(no_match_probability(12)) - math.exp(-1)) < 1e-8, "Approaches 1/e."
"SUCCESS: You counted derangements by inclusion-exclusion."
```
Hint: The k-th term of the alternating sum is (−1)^k/k!, for k from 0 to n. Use `Fraction` to keep it exact.
:::

## 4. The union bound and multiple testing

Inclusion–exclusion is exact but can be long. Often a quick upper limit is enough, and the **union bound** gives one: P(A₁ ∪ … ∪ Aₙ) ≤ P(A₁) + … + P(Aₙ). It holds for any events, independent or not, because adding the probabilities counts overlapping outcomes more than once. It is the basis of countless safety and reliability estimates: if each of 100 parts fails with probability 10⁻⁴, the chance that any fails is at most 1%.

It also explains a trap in science. A test that gives a false alarm 5% of the time, applied to 20 different questions where nothing is really going on, produces at least one false alarm with probability 1 − 0.95²⁰ ≈ 64% if the tests are independent. Report only the "significant" ones and the result looks like a discovery. The **Bonferroni correction** uses the union bound in reverse: test each of m questions at level α/m, and the chance of any false alarm is at most α, whatever the dependence between tests.

::: math
\[ P\Big(\bigcup_{i=1}^m A_i\Big) \le \sum_{i=1}^m P(A_i), \qquad m \text{ tests at level } \alpha/m \;\Rightarrow\; P(\text{any false alarm}) \le \alpha \]
In code: simulate 100,000 studies, each running 20 independent tests on pure noise, and count how often at least one test is "significant" at 5%, then with the Bonferroni level 0.25%; repeat with 20 strongly dependent tests.
:::

Predict before running: with Bonferroni's correction and independent tests, is the chance of any false alarm exactly 5%, a bit less, or a bit more?

```python type
m, alpha, n_studies = 20, 0.05, 100_000
u = rng.random((n_studies, m))
print(f"independent tests: P(any p < 0.05) = {np.mean((u < alpha).any(axis=1)):.4f} (exact 1 - 0.95^20 = {1 - 0.95 ** 20:.4f}); union bound {m * alpha:.2f}")
print(f"independent tests, Bonferroni: P(any p < {alpha / m}) = {np.mean((u < alpha / m).any(axis=1)):.4f} (exact {1 - (1 - alpha / m) ** m:.4f}; bound {alpha})")
shared = rng.random((n_studies, 1))
u_dep = np.clip(shared + 0.02 * rng.standard_normal((n_studies, m)), 0, 1)
print(f"dependent tests: P(any p < 0.05) = {np.mean((u_dep < alpha).any(axis=1)):.4f}; Bonferroni: {np.mean((u_dep < alpha / m).any(axis=1)):.4f}")
```

```output
independent tests: P(any p < 0.05) = 0.6397 (exact 1 - 0.95^20 = 0.6415); union bound 1.00
independent tests, Bonferroni: P(any p < 0.0025) = 0.0493 (exact 0.0488; bound 0.05)
dependent tests: P(any p < 0.05) = 0.0867; Bonferroni: 0.0402
```

With 20 independent tests on pure noise, 64% of studies find at least one "significant" result, matching 1 − 0.95²⁰; the union bound, 1.0, is true but useless here. With Bonferroni's level of 0.0025, the chance of any false alarm falls to about 4.9% in the simulation (exactly 4.88%), slightly below the guaranteed 5%. When the 20 tests are strongly dependent, nearly measuring the same thing, false alarms cluster in the same studies: only about 9% of studies have any at all, instead of 64%, and with Bonferroni about 4%, comfortably below 5%. The bound holds whatever the dependence, but it is more cautious than necessary when tests overlap.

## 5. Why the rules are not optional

Why should beliefs obey these rules? A betting argument, due to Frank Ramsey and Bruno de Finetti, answers. Suppose someone's probability for an event is the price at which they will buy or sell a ticket paying £1 if it happens. If their probabilities for A and for not-A add up to more than 1, say 0.6 and 0.5, a bookmaker sells them both tickets for £1.10 and pays out exactly £1, whatever happens: a sure gain of 10p. If they add to less than 1, the bookmaker buys both. Such a guaranteed-loss set of bets is called a **Dutch book**.

The **Dutch book theorem** says that a person can be protected from every such book exactly when their prices satisfy Kolmogorov's axioms. That makes the axioms rules of consistency, not just conventions. It is also how bookmakers make money in practice: their prices for all the outcomes of a race add up to more than 1, the **overround**, so that a balanced book guarantees a profit whichever horse wins.

::: math
\[ q_A + q_{A^c} > 1:\ \text{sell both, gain } q_A + q_{A^c} - 1; \qquad q_A + q_{A^c} < 1:\ \text{buy both, gain } 1 - q_A - q_{A^c}; \qquad \text{overround} = \sum_i q_i - 1 \]
In code: compute the bookmaker's guaranteed gain against incoherent prices, then convert a set of horse-race odds into implied probabilities, find the overround, and show the stakes that give the same profit whichever horse wins.
:::

Predict before running: decimal odds of 2.0, 3.0 and 4.0 on a three-horse race imply probabilities of 1/2, 1/3 and 1/4. Is the bookmaker guaranteed a profit?

```python type
def sure_gain_demo(qA, qnotA):
    total = qA + qnotA
    if total > 1:
        return "sell both tickets", total - 1
    if total < 1:
        return "buy both tickets", 1 - total
    return "no sure gain", 0.0
for qA, qn in ((0.6, 0.5), (0.3, 0.6), (0.7, 0.3)):
    action, gain = sure_gain_demo(qA, qn)
    print(f"prices {qA} and {qn}: {action}, guaranteed gain {gain:.2f} per pound")
odds = {"Alpha": 2.0, "Bravo": 3.0, "Charlie": 4.0}
implied = {h: 1 / o for h, o in odds.items()}
over = sum(implied.values()) - 1
print("implied probabilities:", {h: round(p, 4) for h, p in implied.items()}, f"; overround {over:.4f}")
total_taken = 1000.0
stakes = {h: total_taken * p / sum(implied.values()) for h, p in implied.items()}
for h in odds:
    print(f"if {h} wins: bookmaker pays {stakes[h] * odds[h]:.2f} out of {total_taken:.2f} taken, keeping {total_taken - stakes[h] * odds[h]:.2f}")
```

```output
prices 0.6 and 0.5: sell both tickets, guaranteed gain 0.10 per pound
prices 0.3 and 0.6: buy both tickets, guaranteed gain 0.10 per pound
prices 0.7 and 0.3: no sure gain, guaranteed gain 0.00 per pound
implied probabilities: {'Alpha': 0.5, 'Bravo': 0.3333, 'Charlie': 0.25} ; overround 0.0833
if Alpha wins: bookmaker pays 923.08 out of 1000.00 taken, keeping 76.92
if Bravo wins: bookmaker pays 923.08 out of 1000.00 taken, keeping 76.92
if Charlie wins: bookmaker pays 923.08 out of 1000.00 taken, keeping 76.92
```

Against prices of 0.6 and 0.5 the bookmaker sells both tickets and gains 10p per pound for certain; against 0.3 and 0.6 it buys both and gains 10p; prices of 0.7 and 0.3 are coherent and offer no sure gain. The odds 2.0, 3.0 and 4.0 imply probabilities summing to 1.0833, an overround of 8.3%. If the £1,000 of bets is spread across the horses in proportion to those implied probabilities, the bookmaker pays out £923.08 whichever horse wins and keeps £76.92, a guaranteed 7.7% of the money taken.

::: challenge The sure gain [medium]
Write `sure_gain(prices)` that takes a list of prices for tickets on a set of mutually exclusive outcomes covering every possibility (each ticket pays 1 if its outcome happens) and returns the guaranteed gain per set of tickets for someone trading against them: sum − 1 if the sum exceeds 1 (sell all), 1 − sum if it is below 1 (buy all), and 0 if it equals 1.
```python starter
def sure_gain(prices):
    return 0.0
```
```python solution
def sure_gain(prices):
    return abs(sum(prices) - 1)
```
```python test
assert abs(sure_gain([0.6, 0.5]) - 0.1) < 1e-12 and abs(sure_gain([0.3, 0.6]) - 0.1) < 1e-12, "Both kinds of incoherence give 10p."
assert abs(sure_gain([1 / 2, 1 / 3, 1 / 4]) - 1 / 12) < 1e-12, "The three-horse race: the overround."
assert sure_gain([0.2, 0.3, 0.5]) == 0.0, "Coherent prices offer no sure gain."
"SUCCESS: You found the Dutch book."
```
Hint: Selling a full set of tickets brings in the sum of the prices and costs exactly 1 to pay out; buying a full set costs the sum and returns exactly 1.
:::

## Reference: the rules of probability

- Axioms: P(A) ≥ 0, P(Ω) = 1, additivity for disjoint events.
- Consequences: P(Aᶜ) = 1 − P(A), P(∅) = 0, A ⊆ B ⇒ P(A) ≤ P(B), P(A ∪ B) = P(A) + P(B) − P(A ∩ B).
- Complement rule: compute "at least one" as 1 − P(none); birthday problem: 23 people for a better-than-even match.
- Inclusion–exclusion for n events: alternating sum over intersections; derangements → 1/e.
- Union bound P(∪Aᵢ) ≤ ΣP(Aᵢ); Bonferroni: test m hypotheses at α/m.
- Dutch book: prices that break the axioms allow a guaranteed loss; bookmakers' overround guarantees profit.

As a transfer task, a website gives each new user a random 6-character code from the 36 letters and digits. Use the birthday approximation to find how many users can sign up before a duplicate code becomes more likely than not, and how many characters the code needs for a one-in-a-million chance of any duplicate among 10 million users. Check the first answer by simulation with a smaller alphabet. The next lesson asks how probabilities change when we learn something: conditional probability.
