# Independence

Two events are **independent** when learning that one happened does not change the probability of the other: P(A | B) = P(A). Independence is the assumption that makes probability calculations easy, because it lets you multiply. The chance that two separate coins both land heads is ½ × ½; the chance that three independent backup systems all fail is the product of their failure probabilities. It is also the assumption most often made without justification, and some of the worst errors in probability, in courtrooms, in finance and in engineering, came from multiplying probabilities of events that were not independent.

[Probability by simulation](#/notebook-lab?lesson=math-probability-by-simulation) used independence to compute the reliability of systems in series and in parallel. This lesson looks at independence itself. It shows that independence is a precise numerical condition, not the same thing as "unrelated" or "disjoint", that events can be independent in pairs but not all together, and that streaks in independent sequences are longer than intuition expects. It then shows how selecting data can create dependence between independent things, and what happens when a common cause breaks the independence that a safety calculation relied on.

Prerequisites: [conditional probability](#/notebook-lab?lesson=math-conditional-probability) and [the rules of probability](#/notebook-lab?lesson=math-probability-rules). Run the demos in order: the first one imports the libraries the rest use.

## 1. The product rule, and what independence is not

Events A and B are independent when P(A ∩ B) = P(A)·P(B). When P(B) > 0 this is the same as P(A | B) = P(A), but the product form is symmetric and works even for events of probability zero. Independence is a fact about the numbers, and it can hold for events that seem connected. Roll two dice: "the total is 7" is independent of "the first die shows 3", because whatever the first die shows, exactly one value of the second makes 7. But "the total is 8" is *not* independent of "the first die shows 3", because a first die of 1 rules 8 out.

A common confusion is between independent and **disjoint** (mutually exclusive). Disjoint events with positive probabilities are never independent: if A and B cannot both happen, then learning B happened tells you A did not, so P(A | B) = 0, not P(A). Disjointness is the strongest kind of dependence.

::: math
\[ A, B \text{ independent} \iff P(A \cap B) = P(A)\,P(B) \iff P(A \mid B) = P(A) \ (P(B) > 0) \]
In code: on the 36 outcomes of two dice, test P(A ∩ B) = P(A)P(B) exactly with `Fraction` for several pairs of events, including a disjoint pair.
:::

Predict before running: is "the total is even" independent of "the first die is even"?

```python type
import math
import itertools
from fractions import Fraction
import numpy as np
import matplotlib.pyplot as plt

dice = list(itertools.product(range(1, 7), repeat=2))
def P(E):
    return Fraction(sum(1 for w in dice if E(w)), len(dice))
pairs = {"total 7  & first is 3": (lambda w: sum(w) == 7, lambda w: w[0] == 3),
         "total 8  & first is 3": (lambda w: sum(w) == 8, lambda w: w[0] == 3),
         "total even & first even": (lambda w: sum(w) % 2 == 0, lambda w: w[0] % 2 == 0),
         "doubles & total 7 (disjoint)": (lambda w: w[0] == w[1], lambda w: sum(w) == 7),
         "first > 4 & max > 4": (lambda w: w[0] > 4, lambda w: max(w) > 4)}
for name, (A, B) in pairs.items():
    pab = P(lambda w: A(w) and B(w))
    print(f"{name:30s}: P(A)P(B) = {str(P(A) * P(B)):6s} P(A and B) = {str(pab):6s} -> {'independent' if pab == P(A) * P(B) else 'dependent'}")
```

```output
total 7  & first is 3         : P(A)P(B) = 1/36   P(A and B) = 1/36   -> independent
total 8  & first is 3         : P(A)P(B) = 5/216  P(A and B) = 1/36   -> dependent
total even & first even       : P(A)P(B) = 1/4    P(A and B) = 1/4    -> independent
doubles & total 7 (disjoint)  : P(A)P(B) = 1/36   P(A and B) = 0      -> dependent
first > 4 & max > 4           : P(A)P(B) = 5/27   P(A and B) = 1/3    -> dependent
```

"Total 7" and "first is 3" are independent: 1/36 either way. "Total 8" and "first is 3" are not: P(A)P(B) is 5/216 but the joint probability is 1/36, a little higher. "Total even" and "first even" are independent, since given the first die's parity the second die decides the total's parity with probability ½. Doubles and a total of 7 cannot happen together, so they are disjoint and strongly dependent. "First > 4" and "max > 4" are dependent in an obvious way: the first event forces the second.

::: challenge Testing independence from a table [easy]
Write `is_independent(table)` where `table` is a 2×2 list of counts `[[n(A and B), n(A and not B)], [n(not A and B), n(not A and not B)]]` for equally likely outcomes. Return True if A and B are exactly independent, using integer or `Fraction` arithmetic (no floating point).
```python starter
def is_independent(table):
    return table[0][0] == table[1][1]
```
```python solution
def is_independent(table):
    (a, b), (c, d) = table
    n = a + b + c + d
    return Fraction(a, n) == Fraction(a + b, n) * Fraction(a + c, n)
```
```python test
assert is_independent([[1, 5], [5, 25]]), "Total 7 and first die 3 on two dice."
assert not is_independent([[1, 5], [4, 26]]), "Total 8 and first die 3."
assert is_independent([[2, 6], [3, 9]]), "Independent with unequal margins."
assert not is_independent([[0, 6], [6, 24]]), "Disjoint events are dependent."
assert is_independent([[5, 5], [5, 5]]), "Four equal cells are independent."
"SUCCESS: You tested the product rule exactly."
```
Hint: Compare P(A and B) = a/n with P(A)·P(B) = ((a + b)/n)·((a + c)/n), where n is the total count.
:::

## 2. Pairwise is not mutual

For three or more events, independence needs more than each pair being independent. Events A, B, C are **mutually independent** when every sub-collection satisfies the product rule: each pair, and also P(A ∩ B ∩ C) = P(A)P(B)P(C). For n events that is 2ⁿ − n − 1 equations. The classic example where the pairs pass and the triple fails uses two fair coins: A = "first is heads", B = "second is heads", C = "the coins match". Any two of these are independent, but A and B together determine C completely.

This is more than a curiosity. In cryptography, the parity bit C = A ⊕ B of two random bits is a perfect one-time pad: C alone reveals nothing about A, yet C together with B reveals A. Secret-sharing schemes are built on exactly this: any one share is independent of the secret, but the shares together are not.

::: math
\[ \text{mutual independence of } A_1, \dots, A_n:\quad P\Big(\bigcap_{i \in S} A_i\Big) = \prod_{i \in S} P(A_i) \text{ for every } S \text{ with } |S| \ge 2 \]
In code: check every pair and the triple for the two-coin events A, B, C, then build n random bits plus their parity bit and count how many sub-collections of the n + 1 bits fail the product rule.
:::

Predict before running: with 3 random bits and their parity bit (4 bits in all), how many of the 11 sub-collections of size 2 or more fail the product rule?

```python type
coins = list(itertools.product("HT", repeat=2))
A = lambda w: w[0] == "H"; B = lambda w: w[1] == "H"; C = lambda w: w[0] == w[1]
def Pc(*events):
    return Fraction(sum(1 for w in coins if all(e(w) for e in events)), len(coins))
for name, evs in (("A,B", (A, B)), ("A,C", (A, C)), ("B,C", (B, C)), ("A,B,C", (A, B, C))):
    prod = math.prod(Pc(e) for e in evs)
    print(f"{name:6s}: product {prod}, joint {Pc(*evs)} -> {'ok' if prod == Pc(*evs) else 'FAILS'}")

def parity_failures(n):
    outcomes = list(itertools.product((0, 1), repeat=n))
    bits = [[w[i] for i in range(n)] + [sum(w) % 2] for w in outcomes]
    fails = []
    for size in range(2, n + 2):
        for S in itertools.combinations(range(n + 1), size):
            joint = Fraction(sum(1 for b in bits if all(b[i] == 1 for i in S)), len(bits))
            if joint != Fraction(1, 2 ** size):
                fails.append(S)
    return fails
for n in (2, 3, 4):
    f = parity_failures(n)
    print(f"{n} bits + parity: {2 ** (n + 1) - (n + 1) - 1} sub-collections, failing: {f}")
```

```output
A,B   : product 1/4, joint 1/4 -> ok
A,C   : product 1/4, joint 1/4 -> ok
B,C   : product 1/4, joint 1/4 -> ok
A,B,C : product 1/8, joint 1/4 -> FAILS
2 bits + parity: 4 sub-collections, failing: [(0, 1, 2)]
3 bits + parity: 11 sub-collections, failing: [(0, 1, 2, 3)]
4 bits + parity: 26 sub-collections, failing: [(0, 1, 2, 3, 4)]
```

Every pair among A, B and C passes, but the triple fails: P(A ∩ B ∩ C) is 1/4, not 1/8, because heads on both coins forces them to match. For n random bits plus their parity bit the pattern holds at every size: the only sub-collection that fails is the whole set of n + 1 bits. Any n of them look like perfectly independent fair coins, and only all of them together reveal the dependence. That is why checking pairs is not enough to prove independence.

## 3. Streaks and the gambler's fallacy

A roulette wheel has come up red ten times in a row. Is black "due"? The **gambler's fallacy** says yes; independence says no. The wheel has no memory, so P(black | ten reds) = P(black). On 18 August 1913 at Monte Carlo, black came up 26 times in a row, and gamblers lost fortunes betting on red, sure that the streak had to end.

The opposite intuition is also wrong: people expect random sequences to alternate more than they do. In 100 fair coin flips the longest run of identical results is usually 6 or 7, and a run of at least 5 almost always appears. People asked to *write* a random-looking sequence rarely include runs that long, which is one way to detect invented data. A subtler fact, found by Miller and Sanjurjo in 2018, is that if you pick the flips that follow a head in a short sequence and compute the fraction that are heads, then average over sequences, you get less than ½. The bias comes from how the proportion is calculated, not from any dependence, and it overturned the classic studies claiming the "hot hand" in basketball is a myth.

::: math
\[ P(X_{11} = \text{black} \mid X_1 = \cdots = X_{10} = \text{red}) = P(X_{11} = \text{black}) \]
In code: simulate 20,000 sequences of 100 fair flips; find the distribution of the longest run, the chance of a run of 5 or more, the frequency of heads straight after five heads in a row, and the average within-sequence proportion of heads after a head for sequences of length 4.
:::

Predict before running: averaged over the sequences of 4 flips that have a head somewhere in the first three flips, what is the mean proportion of heads among flips that follow a head?

```python type
rng = np.random.default_rng(1)
flips = rng.integers(0, 2, (20_000, 100))
def longest_run(row):
    best = cur = 1
    for i in range(1, len(row)):
        cur = cur + 1 if row[i] == row[i - 1] else 1
        best = max(best, cur)
    return best
runs = np.array([longest_run(r) for r in flips])
print(f"longest run in 100 flips: median {int(np.median(runs))}, P(run >= 5) = {np.mean(runs >= 5):.3f}, P(run >= 8) = {np.mean(runs >= 8):.3f}")
after5 = []
for r in flips:
    s = np.convolve(r, np.ones(5, dtype=int), "valid")
    idx = np.nonzero(s[:-1] == 5)[0] + 5
    after5.extend(r[idx])
print(f"flips following five heads in a row: {len(after5)}, fraction heads {np.mean(after5):.4f}")
props = []
for seq in itertools.product((0, 1), repeat=4):
    follow = [seq[i + 1] for i in range(3) if seq[i] == 1]
    if follow:
        props.append(Fraction(sum(follow), len(follow)))
print(f"length-4 sequences with a head in the first three flips: {len(props)}; mean proportion of heads after a head = {sum(props) / len(props)} = {float(sum(props) / len(props)):.4f}")
```

```output
longest run in 100 flips: median 7, P(run >= 5) = 0.970, P(run >= 8) = 0.315
flips following five heads in a row: 59596, fraction heads 0.4999
length-4 sequences with a head in the first three flips: 14; mean proportion of heads after a head = 17/42 = 0.4048
```

The longest run in 100 flips has median 7, a run of 5 or more appears in about 97% of sequences, and a run of 8 or more in about 31%. After five heads in a row, the next flip is heads about half the time: the coin has no memory. Yet the average proportion of heads after a head, computed within each of the 14 length-4 sequences that have a head to follow, is 17/42 ≈ 0.405, well below ½. The flips are independent; the estimator is biased, because in short sequences a streak of heads uses up the flips that could follow it. A study of basketball shooting has to correct for this before concluding anything about streaks.

## 4. Conditional independence and Berkson's paradox

Two events can be independent but become dependent once you condition on a third, or the reverse. Suppose a university admits applicants whose combined score in two independent qualities, say exam results and interview skill, is above a threshold. Among *admitted* students, the two qualities are negatively correlated: a student with weak exam results must have had a strong interview to get in. This is **Berkson's paradox**, first described in 1946 for hospital patients: two diseases that are independent in the population appear associated among hospital patients, because having either one is a reason to be in hospital.

Conditioning can also remove dependence. Two children's heights are correlated because both depend on their parents' heights; given the parents' heights, they are close to independent. Such events are **conditionally independent** given the common cause. Knowing which way the dependence goes when you condition is the core of reasoning about causes, and it decides which variables a study should and should not control for.

::: math
\[ A \perp B \mid C \iff P(A \cap B \mid C) = P(A \mid C)\,P(B \mid C) \]
In code: draw 100,000 independent standard-normal pairs (exam, interview), admit those with exam + interview > 1.5, and compare the correlation in the whole population with the correlation among those admitted; then show conditional independence given a common cause.
:::

Predict before running: what is the correlation between exam and interview scores among admitted students?

```python type
n = 100_000
exam = rng.standard_normal(n)
interview = rng.standard_normal(n)
admitted = exam + interview > 1.5
print(f"population correlation: {np.corrcoef(exam, interview)[0, 1]:+.3f}")
print(f"admitted ({admitted.mean():.1%}): correlation {np.corrcoef(exam[admitted], interview[admitted])[0, 1]:+.3f}")
print(f"P(strong interview > 1) overall {np.mean(interview > 1):.3f}; among admitted with weak exam (< 0): {np.mean(interview[admitted & (exam < 0)] > 1):.3f}")
parent = rng.standard_normal(n)
child1 = parent + rng.standard_normal(n)
child2 = parent + rng.standard_normal(n)
narrow = np.abs(parent - 0.5) < 0.05
print(f"siblings: correlation {np.corrcoef(child1, child2)[0, 1]:+.3f}; with parent fixed near 0.5: {np.corrcoef(child1[narrow], child2[narrow])[0, 1]:+.3f}")
```

```output
population correlation: -0.000
admitted (14.4%): correlation -0.673
P(strong interview > 1) overall 0.157; among admitted with weak exam (< 0): 1.000
siblings: correlation +0.501; with parent fixed near 0.5: -0.019
```

In the whole population the two scores are uncorrelated, as they were generated. Among the roughly 14% admitted, the correlation is strongly negative, about −0.67, created entirely by the selection. A weak-exam admit had to have an interview score above 1.5, so every one of them shows a strong interview, compared with 16% in the population. The siblings show the opposite effect: their heights correlate at about 0.5 through the shared parent, and with the parent held fixed the correlation vanishes.

::: challenge Mutual independence [medium]
Write `mutually_independent(outcomes, events)` where `outcomes` is a list of equally likely outcomes and `events` a list of functions. Return True if the events are mutually independent: the product rule holds for every sub-collection of size 2 or more. Use `Fraction` for exact arithmetic.
```python starter
def mutually_independent(outcomes, events):
    n = len(outcomes)
    p = lambda es: Fraction(sum(1 for w in outcomes if all(e(w) for e in es)), n)
    return all(p([a, b]) == p([a]) * p([b]) for a, b in itertools.combinations(events, 2))
```
```python solution
def mutually_independent(outcomes, events):
    n = len(outcomes)
    p = lambda es: Fraction(sum(1 for w in outcomes if all(e(w) for e in es)), n)
    for size in range(2, len(events) + 1):
        for S in itertools.combinations(events, size):
            if p(list(S)) != math.prod(p([e]) for e in S):
                return False
    return True
```
```python test
assert not mutually_independent(coins, [A, B, C]), "Pairwise independent but not mutually independent."
assert mutually_independent(coins, [A, B]), "Two separate coins."
_three = list(itertools.product((0, 1), repeat=3))
assert mutually_independent(_three, [lambda w: w[0] == 1, lambda w: w[1] == 1, lambda w: w[2] == 1]), "Three separate bits."
assert not mutually_independent(dice, [lambda w: sum(w) == 8, lambda w: w[0] == 3]), "A dependent pair."
"SUCCESS: You checked every sub-collection."
```
Hint: Loop over sizes 2 to len(events) with `itertools.combinations`, and compare each joint probability with the product of the single probabilities.
:::

## 5. When multiplying goes wrong: common causes

In 1999 Sally Clark was convicted of murdering her two baby sons, partly on expert testimony that the chance of two cot deaths in one affluent non-smoking family was 1 in 8,543 squared, about 1 in 73 million. Squaring assumed the two deaths were independent. They are not: genetic and environmental factors shared by siblings raise the risk of a second cot death substantially. The conviction was overturned in 2003, and the Royal Statistical Society issued a statement about the misuse of statistics in the case. (The testimony also committed the prosecutor's fallacy, confusing P(evidence | innocent) with P(innocent | evidence), a [Bayes' theorem](#/notebook-lab?lesson=math-bayes-theorem) error.)

Engineers face the same issue with redundancy. Three pumps that each fail on demand with probability 10⁻³ give a failure probability of 10⁻⁹ if they fail independently. But a shared cause, the same power supply, a flood, a design flaw common to all three, can take them all out together. The standard **beta-factor model** says a fraction β of each pump's failure probability comes from common causes that fail every pump at once. With β = 5%, a typical value, the system fails with probability about 5 × 10⁻⁵, about 50,000 times the independent estimate.

::: math
\[ P(\text{all } k \text{ fail}) \approx \beta q + \big((1 - \beta)\, q\big)^k \qquad \text{(beta-factor model, per-unit failure probability } q) \]
In code: compute the failure probability of a system of k pumps under independence and under the beta-factor model, check the model by simulating one million demands, and show how the benefit of adding pumps levels off.
:::

Predict before running: with β = 5% and q = 10⁻³, how much safer is a system of four pumps than a system of two?

```python type
q, beta = 1e-3, 0.05
def p_fail(k, q, beta):
    return beta * q + ((1 - beta) * q) ** k
for k in (1, 2, 3, 4):
    print(f"{k} pumps: independent {q ** k:.2e}, beta-factor {p_fail(k, q, beta):.3e}")
demands = 1_000_000
common = rng.random(demands) < beta * q
indep = rng.random((demands, 3)) < (1 - beta) * q
sim_fail = common | indep.all(axis=1)
print(f"simulation of {demands:,} demands, 3 pumps: {sim_fail.sum()} failures -> {sim_fail.mean():.2e}")
print(f"ratio two pumps / four pumps: {p_fail(2, q, beta) / p_fail(4, q, beta):.3f}")
```

```output
1 pumps: independent 1.00e-03, beta-factor 1.000e-03
2 pumps: independent 1.00e-06, beta-factor 5.090e-05
3 pumps: independent 1.00e-09, beta-factor 5.000e-05
4 pumps: independent 1.00e-12, beta-factor 5.000e-05
simulation of 1,000,000 demands, 3 pumps: 43 failures -> 4.30e-05
ratio two pumps / four pumps: 1.018
```

Assuming independence, each extra pump multiplies safety by a thousand. Under the beta-factor model, two pumps already fail with probability about 5.1 × 10⁻⁵, almost all of it common-cause failure, and the third and fourth pumps barely help: four pumps are only about 2% safer than two. The simulation of a million demands with three pumps gives 43 failures, a rate of 4.3 × 10⁻⁵; the model predicts about 50, and with so few events a count of 43 is well within sampling noise. To make the system safer, the engineer has to reduce β, using diverse designs, separate power supplies and separate rooms, not add more identical pumps.

## Reference: independence

- Independent: P(A ∩ B) = P(A)P(B), equivalently P(A | B) = P(A); disjoint events with positive probability are dependent.
- Mutual independence needs the product rule for every sub-collection; pairwise independence is weaker (parity bits).
- Independent sequences have no memory, but contain longer streaks than intuition expects; within-sequence streak statistics can be biased.
- Selection on a combination of independent variables creates dependence (Berkson); conditioning on a common cause can remove it.
- Common causes break independence: beta-factor model P ≈ βq + ((1 − β)q)^k; diversity beats duplication.

As a transfer task, a password policy requires 8 characters drawn from 62 symbols. Compute the number of passwords if each character is independent and uniform, then estimate how this changes if people pick a dictionary word of 8 letters followed by a digit, and discuss why the second model makes the characters strongly dependent. Then simulate a sequence generator that has a small tendency to repeat the previous symbol and use the longest-run statistic to detect it. The next lesson counts outcomes carefully to compute probabilities: counting and probability.
