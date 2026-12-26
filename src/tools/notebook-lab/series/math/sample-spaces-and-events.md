# Sample spaces and events

Every probability calculation starts, whether it says so or not, with a list of everything that could happen. Roll two dice: 36 possible results. Toss a coin until a head appears: infinitely many. Pick a random point in a square: uncountably many. That list is the **sample space**, and the questions we ask, "is the total seven?", "does it take more than three tosses?", "is the point inside the circle?", pick out parts of it called **events**. Getting the sample space right is most of the work: many famous probability mistakes, by beginners and by great mathematicians, come from silently choosing the wrong one.

[Probability by simulation](#/notebook-lab?lesson=math-probability-by-simulation) treated probability as long-run frequency and estimated it by repeating experiments. This lesson builds the precise language underneath. It represents outcomes and events as Python sets and computes with them, shows how a wrongly chosen sample space gives wrong answers and how to tell, handles an infinite sample space with a geometric series, meets continuous sample spaces where probability is area, including a paradox that shows why "random" must always be defined, and ends with partitions, which describe what an observation can and cannot tell you.

Prerequisites: [probability by simulation](#/notebook-lab?lesson=math-probability-by-simulation), [counting possibilities](#/notebook-lab?lesson=math-counting-possibilities) and [infinite series](#/notebook-lab?lesson=math-infinite-series). Run the demos in order: the first one imports the libraries the rest use.

## 1. Outcomes and events as sets

The sample space Ω is the set of all possible outcomes of an experiment, each outcome described completely. For two dice, a red one and a blue one, an outcome is a pair (red, blue), and Ω has 6 × 6 = 36 of them. An **event** is any subset of Ω: "the total is 7" is the set of six pairs (1, 6), (2, 5), …, (6, 1). Events combine with set operations: A ∪ B ("A or B"), A ∩ B ("A and B") and the complement Aᶜ ("not A"). Two events are **disjoint** if they share no outcomes.

When all outcomes are equally likely, as for fair dice, the probability of an event is simply the number of its outcomes divided by the size of Ω: P(A) = |A|/|Ω|. Python's `itertools.product` builds Ω, sets do the operations, and the `Fraction` type keeps answers exact. A simulation then checks the counting by rolling a million pairs and comparing frequencies.

::: math
\[ \Omega = \{(r, b) : r, b \in \{1, \dots, 6\}\}, \quad |\Omega| = 36, \qquad P(A) = \frac{|A|}{|\Omega|}, \qquad P(A \cup B) = P(A) + P(B) - P(A \cap B) \]
In code: build Ω for two dice, define the events "total 7", "doubles" and "at least one six", compute probabilities of the events and their combinations exactly, and check them by simulation.
:::

Predict before running: what is the probability of rolling at least one six with two dice?

```python type
import math
import itertools
from fractions import Fraction
import numpy as np
import matplotlib.pyplot as plt

omega = set(itertools.product(range(1, 7), repeat=2))
P = lambda event: Fraction(len(event), len(omega))
seven = {w for w in omega if sum(w) == 7}
doubles = {w for w in omega if w[0] == w[1]}
six = {w for w in omega if 6 in w}
print(f"|Omega| = {len(omega)}; P(total 7) = {P(seven)}, P(doubles) = {P(doubles)}, P(at least one six) = {P(six)}")
print(f"P(7 or doubles) = {P(seven | doubles)} (disjoint, so {P(seven)} + {P(doubles)}); P(six and doubles) = {P(six & doubles)}; P(not six) = {P(omega - six)}")
print(f"inclusion-exclusion: P(six or doubles) = {P(six | doubles)} = {P(six)} + {P(doubles)} - {P(six & doubles)}")
rng = np.random.default_rng(1)
rolls = rng.integers(1, 7, size=(1_000_000, 2))
print(f"simulation: total 7 {np.mean(rolls.sum(axis=1) == 7):.4f} (exact {float(P(seven)):.4f}); at least one six {np.mean((rolls == 6).any(axis=1)):.4f} (exact {float(P(six)):.4f})")
```

```output
|Omega| = 36; P(total 7) = 1/6, P(doubles) = 1/6, P(at least one six) = 11/36
P(7 or doubles) = 1/3 (disjoint, so 1/6 + 1/6); P(six and doubles) = 1/36; P(not six) = 25/36
inclusion-exclusion: P(six or doubles) = 4/9 = 11/36 + 1/6 - 1/36
simulation: total 7 0.1665 (exact 0.1667); at least one six 0.3054 (exact 0.3056)
```

Ω has 36 outcomes. A total of 7 has probability 1/6, doubles 1/6, and at least one six 11/36, not 2/6, because the outcome (6, 6) would be counted twice. "Seven" and "doubles" are disjoint (a double always has an even total), so their probabilities simply add to 1/3. "Six" and "doubles" overlap in one outcome, and inclusion–exclusion subtracts it: 11/36 + 6/36 − 1/36 = 4/9. A million simulated rolls agree with the exact values to about three decimals.

::: challenge Probabilities by enumeration [easy]
Write `dice_prob(condition, n_dice=2)` that enumerates all outcomes of rolling n_dice fair dice and returns, as a `Fraction`, the probability that `condition(outcome)` is true, where an outcome is a tuple of the dice values.
```python starter
def dice_prob(condition, n_dice=2):
    return Fraction(1, 6)
```
```python solution
def dice_prob(condition, n_dice=2):
    outcomes = list(itertools.product(range(1, 7), repeat=n_dice))
    return Fraction(sum(1 for w in outcomes if condition(w)), len(outcomes))
```
```python test
assert dice_prob(lambda w: sum(w) == 7) == Fraction(1, 6), "Total 7 with two dice."
assert dice_prob(lambda w: 6 in w) == Fraction(11, 36), "At least one six."
assert dice_prob(lambda w: sum(w) == 10, n_dice=3) == Fraction(27, 216), "Three dice totalling 10: 27 ways."
assert dice_prob(lambda w: len(set(w)) == 4, n_dice=4) == Fraction(360, 1296), "Four dice all different: 6 x 5 x 4 x 3 ways."
"SUCCESS: You computed probabilities by listing the sample space."
```
Hint: Use `itertools.product(range(1, 7), repeat=n_dice)` for the outcomes, count those satisfying the condition, and divide by the total with `Fraction`.
:::

## 2. Choosing the sample space

The rule P(A) = |A|/|Ω| only works if the outcomes in Ω really are equally likely, and that is a claim about the world, not about mathematics. In 1754 the great mathematician Jean d'Alembert argued that tossing two coins has three outcomes, two heads, two tails, or one of each, and so the chance of two heads is 1/3. He had listed the outcomes correctly but wrongly assumed they were equally likely: "one of each" happens in two ways, HT and TH, so it is twice as likely as the others, and P(two heads) = 1/4.

The safe method is to describe each outcome in enough detail that equal likelihood is justified by symmetry, typically by labelling the objects (a red die and a blue die) even when they look identical. If the outcomes of a coarser description are wanted, they can be counted from the fine one. When in doubt, an experiment or simulation decides between rival sample spaces, as it decides for the sum of two dice below: treating the 21 unordered pairs as equally likely gives wrong answers.

::: math
\[ \text{ordered pairs: } 36 \text{ equally likely}, \ P(\text{total } 7) = \tfrac{6}{36}; \qquad \text{unordered pairs: } 21, \text{ not equally likely}, \ \text{naive } P = \tfrac{3}{21} \]
In code: compute P(two heads) and P(total 7 with two dice) with the ordered and the unordered sample spaces, and compare both with simulation.
:::

Predict before running: if the 21 unordered pairs of two dice were equally likely, what would P(double six) be, and what is it really?

```python type
coins_ordered = list(itertools.product("HT", repeat=2))
coins_unordered = sorted({tuple(sorted(w)) for w in coins_ordered})
print(f"coins, ordered {coins_ordered}: P(HH) = {Fraction(1, len(coins_ordered))}; unordered {coins_unordered}: naive P(HH) = {Fraction(1, len(coins_unordered))}")
flips = rng.integers(0, 2, size=(1_000_000, 2))
print(f"simulation: P(two heads) = {np.mean(flips.sum(axis=1) == 2):.4f}")
dice_unordered = sorted({tuple(sorted(w)) for w in omega})
naive7 = Fraction(sum(1 for w in dice_unordered if sum(w) == 7), len(dice_unordered))
naive66 = Fraction(1, len(dice_unordered))
print(f"dice: {len(dice_unordered)} unordered pairs; naive P(total 7) = {naive7}, true {P(seven)}; naive P(double six) = {naive66}, true {P({(6, 6)})}")
print(f"simulation: P(total 7) = {np.mean(rolls.sum(axis=1) == 7):.4f}, P(double six) = {np.mean((rolls == 6).all(axis=1)):.4f}")
```

```output
coins, ordered [('H', 'H'), ('H', 'T'), ('T', 'H'), ('T', 'T')]: P(HH) = 1/4; unordered [('H', 'H'), ('H', 'T'), ('T', 'T')]: naive P(HH) = 1/3
simulation: P(two heads) = 0.2502
dice: 21 unordered pairs; naive P(total 7) = 1/7, true 1/6; naive P(double six) = 1/21, true 1/36
simulation: P(total 7) = 0.1665, P(double six) = 0.0279
```

With two coins, the unordered description has three outcomes and suggests P(two heads) = 1/3, while the ordered one has four and gives 1/4; the simulation gives 0.250. For dice, the 21 unordered pairs suggest P(total 7) = 1/7 and P(double six) = 1/21 ≈ 0.048, but the true values are 1/6 and 1/36 ≈ 0.028, as the simulation confirms. Each mixed pair such as {1, 6} can happen in two orders, while each double happens in only one.

## 3. An infinite sample space

Toss a fair coin until the first head. The outcome is the number of tosses needed, which can be any positive whole number, so Ω = {1, 2, 3, …} is infinite. The outcomes are not equally likely: the first head comes on toss k only if the first k − 1 tosses are tails and toss k is a head, probability (1/2)^k. These probabilities form a geometric series that sums to 1, as probabilities of all outcomes must.

Events are now infinite sets, and their probabilities are sums of series. "The first head comes on an even toss" is {2, 4, 6, …}, with probability 1/4 + 1/16 + 1/64 + … = 1/3. With a biased coin showing heads with probability p, the same reasoning gives (1 − p)/(2 − p). The ideas from [infinite series](#/notebook-lab?lesson=math-infinite-series) carry over directly; only now each term is a probability.

::: math
\[ P(\text{first head on toss } k) = (1 - p)^{k-1}p, \qquad \sum_{k \ge 1}(1 - p)^{k-1}p = 1, \qquad P(\text{even}) = \sum_{j \ge 1}(1 - p)^{2j-1}p = \frac{1 - p}{2 - p} \]
In code: check that the probabilities sum to 1, compute P(even) and P(more than 3 tosses) as series and in closed form, and simulate a million runs of tossing until the first head.
:::

Predict before running: with a fair coin, what is the probability that the first head needs more than three tosses?

```python type
p = 0.5
terms = [(1 - p) ** (k - 1) * p for k in range(1, 60)]
print(f"sum of the first 59 probabilities: {sum(terms):.15f}")
print(f"P(even) series {sum(terms[1::2]):.10f}, closed form (1-p)/(2-p) = {(1 - p) / (2 - p):.10f}")
print(f"P(more than 3) = 1 - P(1) - P(2) - P(3) = {1 - sum(terms[:3]):.4f} = (1/2)^3")
first_head = rng.geometric(p, size=1_000_000)
print(f"simulation: P(even) {np.mean(first_head % 2 == 0):.4f}, P(more than 3) {np.mean(first_head > 3):.4f}, longest wait {first_head.max()} tosses")
```

```output
sum of the first 59 probabilities: 1.000000000000000
P(even) series 0.3333333333, closed form (1-p)/(2-p) = 0.3333333333
P(more than 3) = 1 - P(1) - P(2) - P(3) = 0.1250 = (1/2)^3
simulation: P(even) 0.3335, P(more than 3) 0.1249, longest wait 19 tosses
```

The probabilities of all outcomes sum to 1 (to fifteen decimals after 59 terms). The first head comes on an even toss with probability exactly 1/3, from the series and the closed form alike, and needs more than three tosses with probability 1/8, the chance that the first three are all tails. The million simulated runs agree, and the longest wait in them was around 20 tosses: every outcome is possible, but long waits are extremely rare.

::: challenge Success on an even trial [medium]
Write `even_first_success(p)` returning the probability that the first success, in independent trials each succeeding with probability p (0 < p ≤ 1), happens on an even-numbered trial. Use the closed form of the series.
```python starter
def even_first_success(p):
    return 0.5
```
```python solution
def even_first_success(p):
    return (1 - p) / (2 - p)
```
```python test
assert abs(even_first_success(0.5) - 1 / 3) < 1e-12, "A fair coin: 1/3."
assert abs(even_first_success(1 / 6) - sum((5 / 6) ** (2 * j - 1) / 6 for j in range(1, 400))) < 1e-12, "Waiting for a six: matches the series."
assert even_first_success(1.0) == 0.0, "Certain success always happens on trial 1, which is odd."
"SUCCESS: You summed probabilities over an infinite event."
```
Hint: The even-trial terms (1 − p)p, (1 − p)³p, … form a geometric series with first term (1 − p)p and ratio (1 − p)².
:::

## 4. Continuous sample spaces and a paradox

Pick a point "at random" in the unit square. Now Ω is the whole square, every single point has probability zero, and probability is measured by area: P(A) = area of A / area of Ω. The event "x + y < 1" is a triangle of area ½, and "the point is within distance 1 of the corner (0, 0)" is a quarter circle of area π/4. Simulating random points and counting how many fall in the region estimates the area, which is the idea behind the Monte Carlo methods of a later lesson.

But "at random" must be specified. In 1889 Joseph Bertrand asked: draw a random chord of a circle; what is the probability that it is longer than the side of the inscribed equilateral triangle? Choosing two random points on the circle gives 1/3. Choosing a random direction and then a random distance of the chord from the centre gives 1/2. Choosing a random point inside the circle as the chord's midpoint gives 1/4. Each answer is correct for its own sample space; the question had none until one was chosen. Real problems, from random arrivals to random defects, require deciding what "random" means physically.

::: math
\[ P(A) = \frac{\text{area}(A)}{\text{area}(\Omega)}, \qquad \text{Bertrand: chord longer than } \sqrt3 \text{ (unit circle)} \iff \text{distance from centre} < \tfrac12 \]
In code: estimate P(x + y < 1) and P(x² + y² < 1) for random points in the unit square, then generate a million random chords of the unit circle by each of Bertrand's three methods and measure the fraction longer than √3.
:::

Predict before running: which of the three chord methods produces the most long chords?

```python type
n = 1_000_000
pts = rng.random((n, 2))
print(f"P(x + y < 1) ~ {np.mean(pts.sum(axis=1) < 1):.4f} (exact 0.5); P(x^2 + y^2 < 1) ~ {np.mean((pts ** 2).sum(axis=1) < 1):.4f} (exact pi/4 = {math.pi / 4:.4f})")
a1, a2 = rng.uniform(0, 2 * math.pi, n), rng.uniform(0, 2 * math.pi, n)
len_endpoints = 2 * np.abs(np.sin((a1 - a2) / 2))
dist = rng.uniform(0, 1, n)
len_radius = 2 * np.sqrt(1 - dist ** 2)
r_mid = np.sqrt(rng.uniform(0, 1, n))
len_midpoint = 2 * np.sqrt(1 - r_mid ** 2)
for name, lengths, exact in (("two random endpoints", len_endpoints, "1/3"), ("random distance from centre", len_radius, "1/2"), ("random midpoint in the disc", len_midpoint, "1/4")):
    print(f"{name:28s}: fraction longer than sqrt 3 = {np.mean(lengths > math.sqrt(3)):.4f} (exact {exact})")
```

```output
P(x + y < 1) ~ 0.4994 (exact 0.5); P(x^2 + y^2 < 1) ~ 0.7852 (exact pi/4 = 0.7854)
two random endpoints        : fraction longer than sqrt 3 = 0.3331 (exact 1/3)
random distance from centre : fraction longer than sqrt 3 = 0.4997 (exact 1/2)
random midpoint in the disc : fraction longer than sqrt 3 = 0.2503 (exact 1/4)
```

The random points land in the triangle half the time and in the quarter circle with frequency 0.785, π/4, so simulation recovers the areas. Bertrand's three methods give 0.333, 0.500 and 0.250: choosing the distance from the centre uniformly makes the most long chords, choosing the midpoint uniformly in the disc the fewest, because most of a disc's area is far from its centre. Three reasonable meanings of "random chord", three different answers.

## 5. Partitions: what an observation tells you

A **partition** of Ω splits it into disjoint events that together cover everything. Any observation produces one: if you are told only the total of two dice, you learn which of the 11 blocks {total = 2}, …, {total = 12} the outcome is in, and nothing more. An event can be **decided** from that observation exactly when it is a union of whole blocks. "The total is even" can be decided from the total; "the dice show doubles" cannot, since a total of 6 might be (3, 3) or (1, 5).

Partitions also split up calculations. Because the blocks are disjoint and cover Ω, the probability of any event A is the sum of the probabilities of its pieces in each block: P(A) = Σᵢ P(A ∩ Bᵢ). This is the seed of the **law of total probability**, which the next lessons develop, and the same idea underlies how information is modelled in statistics and finance: what is known at a given moment is a partition of the possible worlds.

::: math
\[ \Omega = B_1 \cup \cdots \cup B_m, \ B_i \cap B_j = \varnothing; \qquad A \text{ decidable} \iff A = \bigcup_{i \in S} B_i; \qquad P(A) = \sum_i P(A \cap B_i) \]
In code: partition the two-dice outcomes by their total, print each block's probability, test which of several events can be decided from the total, and compute P(doubles) as a sum over the blocks.
:::

Predict before running: can the event "the larger die shows 6" be decided from the total alone?

```python type
blocks = {s: {w for w in omega if sum(w) == s} for s in range(2, 13)}
print("block probabilities:", ", ".join(f"{s}: {P(b)}" for s, b in blocks.items()))
def decidable_demo(event, partition):
    return all(block <= event or not (block & event) for block in partition)
events = {"total is even": {w for w in omega if sum(w) % 2 == 0}, "total at least 10": {w for w in omega if sum(w) >= 10},
          "doubles": doubles, "larger die shows 6": {w for w in omega if max(w) == 6}}
for name, ev in events.items():
    print(f"{name:20s}: P = {str(P(ev)):5s}; decidable from the total? {decidable_demo(ev, blocks.values())}")
print("P(doubles) as a sum over blocks:", " + ".join(str(P(doubles & b)) for b in blocks.values() if doubles & b), "=", sum(P(doubles & b) for b in blocks.values()))
```

```output
block probabilities: 2: 1/36, 3: 1/18, 4: 1/12, 5: 1/9, 6: 5/36, 7: 1/6, 8: 5/36, 9: 1/9, 10: 1/12, 11: 1/18, 12: 1/36
total is even       : P = 1/2  ; decidable from the total? True
total at least 10   : P = 1/6  ; decidable from the total? True
doubles             : P = 1/6  ; decidable from the total? False
larger die shows 6  : P = 11/36; decidable from the total? False
P(doubles) as a sum over blocks: 1/36 + 1/36 + 1/36 + 1/36 + 1/36 + 1/36 = 1/6
```

The 11 totals have probabilities from 1/36 (totals 2 and 12) up to 1/6 (total 7). "Total is even" and "total at least 10" can be decided from the total, since each is a union of whole blocks. "Doubles" cannot, and neither can "larger die shows 6": a total of 8 could be (2, 6) or (4, 4). Adding the pieces of "doubles" in each even-total block, 1/36 six times, gives 1/6, as it must.

::: challenge Can the observation decide it? [medium]
Write `decidable(event, partition)` returning `True` if the set `event` is a union of whole blocks of `partition` (a list of disjoint sets covering the sample space), and `False` otherwise.
```python starter
def decidable(event, partition):
    return len(event) > 0
```
```python solution
def decidable(event, partition):
    return all(block <= event or not (block & event) for block in partition)
```
```python test
_parts = list(blocks.values())
assert decidable({w for w in omega if sum(w) % 3 == 0}, _parts), "A multiple of 3 is decided by the total."
assert not decidable(doubles, _parts), "Doubles are not."
_by_red = [{w for w in omega if w[0] == r} for r in range(1, 7)]
assert decidable({w for w in omega if w[0] > 4}, _by_red) and not decidable(seven, _by_red), "Seeing only the red die decides red > 4 but not a total of 7."
assert decidable(set(), _parts) and decidable(omega, _parts), "The impossible and certain events are always decidable."
"SUCCESS: You tested what an observation can decide."
```
Hint: The event is decidable if every block lies either entirely inside it or entirely outside it; use the subset test `<=` and the intersection `&`.
:::

## Reference: sample spaces and events

- The sample space Ω lists every outcome in full detail; events are subsets; combine with ∪, ∩ and complements.
- Equally likely outcomes: P(A) = |A|/|Ω|; equal likelihood must be justified, usually by labelling identical objects.
- Inclusion–exclusion: P(A ∪ B) = P(A) + P(B) − P(A ∩ B).
- Infinite discrete Ω: probabilities are terms of a series summing to 1; first success on trial k has probability (1 − p)^{k−1}p.
- Continuous Ω: probability is area (or length, volume); "random" must be defined, as Bertrand's paradox shows.
- A partition records what an observation reveals; an event is decidable if it is a union of blocks; P(A) = Σ P(A ∩ Bᵢ).

As a transfer task, a family has two children, each equally likely to be a boy or a girl and born on any day of the week. List the sample space of 196 equally likely outcomes, and compute the probability that both are boys given each of these pieces of information: at least one is a boy; the older one is a boy; at least one is a boy born on a Tuesday. Explain with the sample space why the three answers differ. The next lesson states the rules that every probability must obey: the rules of probability.
