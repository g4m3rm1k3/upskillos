# Conditional probability

Probabilities change when we learn things. The chance that a patient has a disease changes when a test comes back positive; the chance of rain tomorrow changes when the barometer drops; the chance that a card is an ace changes when you see it is red. **Conditional probability** is the rule for updating: P(A | B), read "the probability of A given B", is how likely A is once we know that B happened. The definition is short, but using it well is subtle, and some of the most famous arguments in probability, about game shows, medical trials and gamblers, are arguments about conditioning.

[Bayes' theorem](#/notebook-lab?lesson=math-bayes-theorem) introduced conditional probability for diagnostic tests and the base-rate fallacy. This lesson goes underneath and beyond. It treats conditioning as shrinking the sample space and uses that to settle a puzzle about families whose answer depends on exactly what you were told. It chains conditional probabilities through sequences of events, shows in the Monty Hall problem that *how* information arrives matters as much as what it says, unpicks Simpson's paradox, where a treatment that is better in every group looks worse overall, and uses **first-step analysis** to find a gambler's chance of going broke.

Prerequisites: [the rules of probability](#/notebook-lab?lesson=math-probability-rules), [sample spaces and events](#/notebook-lab?lesson=math-sample-spaces-and-events) and [Bayes' theorem](#/notebook-lab?lesson=math-bayes-theorem). Run the demos in order: the first one imports the libraries the rest use.

## 1. Conditioning shrinks the sample space

The definition is P(A | B) = P(A ∩ B)/P(B), for P(B) > 0. With equally likely outcomes this is simply |A ∩ B|/|B|: learning that B happened throws away every outcome outside B, and among those left, the ones in A are counted. The new probabilities still obey all the rules of probability; they are a probability on the smaller sample space B.

The classic test is a family with two children, each equally likely to be a boy or a girl. Told "at least one is a boy", the sample space shrinks from {BB, BG, GB, GG} to {BB, BG, GB}, and P(both boys) = 1/3. Told "the older one is a boy", it shrinks to {BB, BG}, and the answer is 1/2. Told "at least one is a boy born on a Tuesday", the answer is 13/27, close to 1/2, because the extra detail makes it much more likely the statement picked out one particular child. Each answer is correct; they differ because the information, the event B, differs.

::: math
\[ P(A \mid B) = \frac{P(A \cap B)}{P(B)} = \frac{|A \cap B|}{|B|} \text{ (equally likely outcomes)} \]
In code: build the 196-outcome sample space of two children with sex and weekday of birth, and compute P(both boys) given each of the three statements exactly with `Fraction`.
:::

Predict before running: given that at least one child is a boy born on a Tuesday, is P(both boys) closer to 1/3 or to 1/2?

```python type
import math
import itertools
from fractions import Fraction
import numpy as np
import matplotlib.pyplot as plt

child = list(itertools.product("BG", range(7)))
omega = list(itertools.product(child, repeat=2))
def cond(A, B):
    inB = [w for w in omega if B(w)]
    return Fraction(sum(1 for w in inB if A(w)), len(inB))
both_boys = lambda w: w[0][0] == "B" and w[1][0] == "B"
statements = {"at least one boy": lambda w: "B" in (w[0][0], w[1][0]),
              "the older is a boy": lambda w: w[0][0] == "B",
              "at least one boy born on a Tuesday (day 2)": lambda w: ("B", 2) in w}
print(f"|Omega| = {len(omega)}; P(both boys) with no information = {cond(both_boys, lambda w: True)}")
for name, B in statements.items():
    print(f"given {name:44s}: P(both boys) = {cond(both_boys, B)}  ({float(cond(both_boys, B)):.4f}); outcomes left {sum(1 for w in omega if B(w))}")
```

```output
|Omega| = 196; P(both boys) with no information = 1/4
given at least one boy                            : P(both boys) = 1/3  (0.3333); outcomes left 147
given the older is a boy                          : P(both boys) = 1/2  (0.5000); outcomes left 98
given at least one boy born on a Tuesday (day 2)  : P(both boys) = 13/27  (0.4815); outcomes left 27
```

With no information P(both boys) is 1/4. "At least one boy" leaves 147 of the 196 outcomes and raises it to 1/3. "The older is a boy" leaves 98 and gives 1/2. "At least one boy born on a Tuesday" leaves 27 and gives 13/27 ≈ 0.481. The Tuesday detail matters because a family with two boys has two chances to contain a Tuesday boy, so such families make up a larger share of the 27 outcomes left.

::: challenge Conditioning by counting [easy]
Write `conditional(outcomes, A, B)` returning P(A | B) as a `Fraction`, where `outcomes` is a list of equally likely outcomes and A and B are functions returning True or False. Return `None` if no outcome satisfies B.
```python starter
def conditional(outcomes, A, B):
    return Fraction(sum(1 for w in outcomes if A(w)), len(outcomes))
```
```python solution
def conditional(outcomes, A, B):
    inB = [w for w in outcomes if B(w)]
    if not inB:
        return None
    return Fraction(sum(1 for w in inB if A(w)), len(inB))
```
```python test
_dice = list(itertools.product(range(1, 7), repeat=2))
assert conditional(_dice, lambda w: sum(w) == 8, lambda w: w[0] == 3) == Fraction(1, 6), "Given the first die is 3, a total of 8 needs a 5."
assert conditional(_dice, lambda w: w[0] == w[1], lambda w: sum(w) == 8) == Fraction(1, 5), "Given a total of 8, doubles: (4, 4) is 1 of 5 ways."
assert conditional(_dice, lambda w: True, lambda w: sum(w) == 13) is None, "Conditioning on an impossible event is undefined."
"SUCCESS: You conditioned by shrinking the sample space."
```
Hint: Keep only the outcomes where B holds; among those, count the ones where A holds too.
:::

## 2. Chains of conditional probabilities

Rearranging the definition gives the **multiplication rule**, P(A ∩ B) = P(A)·P(B | A), and repeating it gives the **chain rule** for many events: P(A₁ ∩ A₂ ∩ … ∩ Aₙ) = P(A₁)·P(A₂ | A₁)·P(A₃ | A₁ ∩ A₂)⋯. It turns a hard question about a whole sequence into easy questions about one step at a time, given what has happened so far. That is how probability trees work, and how language models compute the probability of a sentence word by word.

Drawing cards without replacement is the standard example. The chance that the first two cards of a shuffled deck are both aces is (4/52)(3/51): after one ace is gone, 3 aces remain among 51 cards. The chance of a flush in five cards (all one suit) is 1 × (12/51)(11/50)(10/49)(9/48), since the first card can be anything and each later card must match its suit. The demo checks such chains against exhaustive counting and simulation.

::: math
\[ P(A_1 \cap \cdots \cap A_n) = P(A_1)\,P(A_2 \mid A_1)\,P(A_3 \mid A_1 \cap A_2)\cdots P(A_n \mid A_1 \cap \cdots \cap A_{n-1}) \]
In code: compute P(first two cards are aces), P(five-card flush) and P(the four aces are spread one in each quarter of the deck) with the chain rule, and check each by counting with combinations or by simulating 200,000 shuffles.
:::

Predict before running: what is the probability that the four aces end up one in each quarter of the shuffled deck (cards 1–13, 14–26, 27–39 and 40–52)?

```python type
p_two_aces = Fraction(4, 52) * Fraction(3, 51)
p_flush = Fraction(12, 51) * Fraction(11, 50) * Fraction(10, 49) * Fraction(9, 48)
print(f"two aces: chain {p_two_aces} = {float(p_two_aces):.5f}; counting C(4,2)/C(52,2) = {Fraction(math.comb(4, 2), math.comb(52, 2))}")
print(f"flush (incl. straight flushes): chain {float(p_flush):.6f}; counting 4 C(13,5)/C(52,5) = {4 * math.comb(13, 5) / math.comb(52, 5):.6f}")
p_spread = Fraction(1) * Fraction(39, 51) * Fraction(26, 50) * Fraction(13, 49)
print(f"one ace in each quarter: chain {p_spread} = {float(p_spread):.5f}")
rng = np.random.default_rng(3)
decks = np.argsort(rng.random((200_000, 52)), axis=1)
ace_positions = np.argsort(decks, axis=1)[:, :4]
quarters = np.sort(ace_positions // 13, axis=1)
print(f"simulation of 200,000 shuffles: {np.mean((quarters == np.arange(4)).all(axis=1)):.5f}")
```

```output
two aces: chain 1/221 = 0.00452; counting C(4,2)/C(52,2) = 1/221
flush (incl. straight flushes): chain 0.001981; counting 4 C(13,5)/C(52,5) = 0.001981
one ace in each quarter: chain 2197/20825 = 0.10550
simulation of 200,000 shuffles: 0.10569
```

The chain rule gives 1/221 for two aces, exactly what counting pairs gives, and about 0.00198 for a flush, matching the count of 4 × C(13, 5) hands. For the aces' spread, think of placing them one at a time: the first goes anywhere, the second must avoid the first ace's quarter (39 of the 51 remaining places), the third must avoid two quarters (26 of 50), the fourth three (13 of 49). The product, 2197/20825 ≈ 0.1055, matches 200,000 simulated shuffles to about three decimals.

## 3. Monty Hall: how the information arrives

A game show has three doors, a car behind one and goats behind the others. You pick door 1. The host, who knows where the car is, opens another door to reveal a goat, and offers you the chance to switch. Should you? Many people, including some mathematicians when the puzzle became famous in 1990, argued it makes no difference: two doors left, so 1/2 each. In fact switching wins with probability 2/3.

The key is that the host's choice is not random: he *must* open a goat door that you did not pick. If your first pick was a goat (probability 2/3), he has only one door he can open, and the remaining door hides the car. Conditioning must use the process that generated the information, not just the information itself. If instead the host opened one of the other doors at random and it happened to show a goat, the same visible situation would give 1/2: what happened is the same, but the event conditioned on is different.

::: math
\[ P(\text{car behind 2} \mid \text{host opens 3}) = \frac{P(\text{host opens 3} \mid \text{car 2})\,P(\text{car 2})}{P(\text{host opens 3})} = \frac{1 \cdot \frac13}{\frac12} = \frac23 \]
In code: play 300,000 games with a host who always reveals a goat, and 300,000 with a host who opens a random other door (discarding the games where he reveals the car), and compare the win rates for sticking and switching.
:::

Predict before running: with the random host, after discarding games where he accidentally shows the car, does switching still help?

```python type
n = 300_000
car = rng.integers(0, 3, n)
pick = np.zeros(n, dtype=int)
def other_door(a, b):
    return 3 - a - b
host_knows = np.where(car == pick, np.where(rng.random(n) < 0.5, 1, 2), other_door(pick, car))
switch_knows = other_door(pick, host_knows)
print(f"host always shows a goat: stick wins {np.mean(car == pick):.4f}, switch wins {np.mean(car == switch_knows):.4f}")
host_random = np.where(rng.random(n) < 0.5, 1, 2)
kept = host_random != car
switch_random = other_door(pick, host_random)
print(f"host opens at random ({kept.mean():.1%} of games kept): stick wins {np.mean(car[kept] == pick[kept]):.4f}, switch wins {np.mean(car[kept] == switch_random[kept]):.4f}")
```

```output
host always shows a goat: stick wins 0.3314, switch wins 0.6686
host opens at random (66.6% of games kept): stick wins 0.4979, switch wins 0.5021
```

With the knowing host, sticking wins about a third of the time and switching about two thirds. With the random host, a third of the games are discarded because he revealed the car, and in the games left, sticking and switching each win about half the time. The doors and goats look the same in both versions; the different conditional probabilities come entirely from the host's rule.

::: challenge Monty Hall with more doors [medium]
Write `switch_win(n_doors)` returning the probability of winning by switching when there are n_doors (n ≥ 3), you pick one, the host (who knows) opens one goat door you did not pick, and you switch to one of the other unopened doors chosen at random.
```python starter
def switch_win(n_doors):
    return (n_doors - 1) / n_doors
```
```python solution
def switch_win(n_doors):
    n = n_doors
    return (n - 1) / n * 1 / (n - 2)
```
```python test
assert abs(switch_win(3) - 2 / 3) < 1e-12, "The classic game: 2/3."
assert abs(switch_win(4) - 3 / 8) < 1e-12, "Four doors: 3/8, still better than sticking (1/4)."
assert all(switch_win(_n) > 1 / _n for _n in range(3, 50)), "Switching always beats sticking."
"SUCCESS: You generalised the Monty Hall problem."
```
Hint: Your first pick is a goat with probability (n − 1)/n. Then the car is behind one of the n − 2 doors you could switch to, and you choose among them at random.
:::

## 4. Simpson's paradox

In a 1986 study of kidney stone treatments, open surgery (A) succeeded in 273 of 350 patients (78%), while a less invasive procedure (B) succeeded in 289 of 350 (83%). B looks better. But split the patients by stone size: for small stones, A succeeded in 81 of 87 (93%) and B in 234 of 270 (87%); for large stones, A in 192 of 263 (73%) and B in 55 of 80 (69%). A is better for small stones *and* for large stones, yet worse overall. This reversal is **Simpson's paradox**.

The explanation is conditional probability. The overall success rate is a weighted average of the group rates, P(success | A) = Σ P(success | A, size)·P(size | A), and the weights differ between treatments: doctors gave the harder surgery mostly to patients with large stones, which are harder to treat, and the gentler procedure mostly to easy cases. Stone size affects both the choice of treatment and the outcome, a **confounder**. Which comparison is right depends on the causal story, and here the within-group comparison is: for a given patient, A works better. This is one reason clinical trials assign treatments at random.

::: math
\[ P(S \mid A) = P(S \mid A, \text{small})\,P(\text{small} \mid A) + P(S \mid A, \text{large})\,P(\text{large} \mid A) \]
In code: tabulate the kidney stone data, compute the success rates within each group and overall, show the overall rate as a weighted average of the group rates, and compute what each treatment's overall rate would be if both had the same mix of patients.
:::

Predict before running: if both treatments were given to the same mix of patients, half small stones and half large, which would have the higher success rate?

```python type
data = {("A", "small"): (81, 87), ("A", "large"): (192, 263), ("B", "small"): (234, 270), ("B", "large"): (55, 80)}
for t in "AB":
    succ = sum(data[(t, s)][0] for s in ("small", "large"))
    tot = sum(data[(t, s)][1] for s in ("small", "large"))
    rates = {s: data[(t, s)][0] / data[(t, s)][1] for s in ("small", "large")}
    weights = {s: data[(t, s)][1] / tot for s in ("small", "large")}
    print(f"treatment {t}: small {rates['small']:.1%}, large {rates['large']:.1%}; overall {succ}/{tot} = {succ / tot:.1%}"
          f" = {weights['small']:.2f} x {rates['small']:.3f} + {weights['large']:.2f} x {rates['large']:.3f}")
    print(f"   with a 50/50 mix of stone sizes: {0.5 * rates['small'] + 0.5 * rates['large']:.1%}")
```

```output
treatment A: small 93.1%, large 73.0%; overall 273/350 = 78.0% = 0.25 x 0.931 + 0.75 x 0.730
   with a 50/50 mix of stone sizes: 83.1%
treatment B: small 86.7%, large 68.8%; overall 289/350 = 82.6% = 0.77 x 0.867 + 0.23 x 0.688
   with a 50/50 mix of stone sizes: 77.7%
```

Within each group A wins: 93.1% against 86.7% for small stones and 73.0% against 68.8% for large. Overall B wins, 82.6% against 78.0%, because 75% of A's patients had large stones while only 23% of B's did. Writing each overall rate as a weighted average makes the cause visible: A's average leans on its weaker large-stone rate. Given the same 50/50 mix of patients, A succeeds 83.1% of the time and B 77.7%: the comparison that matters for choosing a treatment for a particular patient.

## 5. First-step analysis: the gambler's ruin

A gambler starts with £k and bets £1 at a time, winning each bet with probability p, until they either reach a target of £N or go broke. What is the chance of reaching the target? Conditioning on the outcome of the *first* bet gives an equation: with probability p they move to k + 1, with probability 1 − p to k − 1, and from there the game starts afresh. So the winning probability w_k satisfies w_k = p·w_{k+1} + (1 − p)·w_{k−1}, with w₀ = 0 and w_N = 1. This **first-step analysis**, the law of total probability applied to the first move, turns a question about endless sequences into a recurrence.

For a fair game, p = ½, the solution is w_k = k/N: a gambler with £10 aiming for £100 succeeds 10% of the time. For an unfair game, with r = (1 − p)/p, it is w_k = (1 − r^k)/(1 − r^N), and even a slight disadvantage is crushing over many bets. In roulette, betting on red wins with probability 18/37, and the same gambler's chance of turning £10 into £100 falls to about 0.3%. Casinos rely on exactly this arithmetic.

::: math
\[ w_k = p\,w_{k+1} + (1 - p)\,w_{k-1},\quad w_0 = 0,\ w_N = 1 \;\Rightarrow\; w_k = \frac kN \ (p = \tfrac12), \qquad w_k = \frac{1 - r^k}{1 - r^N},\ r = \frac{1 - p}p \]
In code: solve the recurrence as a linear system for N = 100 and compare with the formulas for a fair coin and for roulette (p = 18/37), then simulate 20,000 gamblers starting with £10 in each game.
:::

Predict before running: starting with £10 and aiming for £100, what is the roulette player's chance of success?

```python type
def ruin_linear(N, p):
    A = np.zeros((N + 1, N + 1)); b = np.zeros(N + 1)
    A[0, 0] = 1; A[N, N] = 1; b[N] = 1
    for k in range(1, N):
        A[k, k] = 1; A[k, k + 1] = -p; A[k, k - 1] = -(1 - p)
    return np.linalg.solve(A, b)
def simulate(k, N, p, n_games=20_000):
    wins = 0
    for _ in range(n_games):
        x = k
        while 0 < x < N:
            x += 1 if rng.random() < p else -1
        wins += x == N
    return wins / n_games
N, k0 = 100, 10
for label, p in (("fair coin", 0.5), ("roulette red", 18 / 37)):
    w = ruin_linear(N, p)
    r = (1 - p) / p
    formula = k0 / N if p == 0.5 else (1 - r ** k0) / (1 - r ** N)
    print(f"{label:12s}: linear system {w[k0]:.5f}, formula {formula:.5f}, simulation {simulate(k0, N, p, 4000):.4f}")
```

```output
fair coin   : linear system 0.10000, formula 0.10000, simulation 0.0978
roulette red: linear system 0.00323, formula 0.00323, simulation 0.0037
```

For the fair coin, the linear system and the formula both give 0.1: starting with a tenth of the target, the gambler succeeds a tenth of the time. For roulette, where each bet is lost slightly more often than won (19 to 18), the chance drops to about 0.0032, about thirty times lower, and the simulation agrees to within its sampling noise. A small edge, applied over the hundreds of bets such a run takes, is decisive.

::: challenge The gambler's ruin [medium]
Write `win_probability(k, N, p)` returning the probability that a gambler starting with k reaches N before 0, betting 1 at a time with win probability p per bet (0 < p < 1).
```python starter
def win_probability(k, N, p):
    return k / N
```
```python solution
def win_probability(k, N, p):
    if p == 0.5:
        return k / N
    r = (1 - p) / p
    return (1 - r ** k) / (1 - r ** N)
```
```python test
assert abs(win_probability(10, 100, 0.5) - 0.1) < 1e-12, "Fair game: k/N."
assert abs(win_probability(10, 100, 18 / 37) - ruin_linear(100, 18 / 37)[10]) < 1e-10, "Roulette: matches the linear system."
assert abs(win_probability(5, 10, 0.6) - ruin_linear(10, 0.6)[5]) < 1e-10, "A favourable game."
assert win_probability(0, 10, 0.4) == 0 and abs(win_probability(10, 10, 0.4) - 1) < 1e-12, "Boundary values."
"SUCCESS: You solved the gambler's ruin by first-step analysis."
```
Hint: For p ≠ ½ use r = (1 − p)/p and w_k = (1 − r^k)/(1 − r^N); for p = ½ the formula becomes k/N.
:::

## Reference: conditional probability

- P(A | B) = P(A ∩ B)/P(B): restrict to B, then measure A within it; a conditional probability is a probability.
- Chain rule: P(A₁ ∩ … ∩ Aₙ) = P(A₁)P(A₂ | A₁)⋯; sequential draws without replacement.
- Condition on how the information was produced (Monty Hall: knowing host 2/3, random host 1/2).
- Simpson's paradox: group rates and overall rates can reverse when a confounder changes the weights.
- First-step analysis: condition on the first move to get a recurrence; gambler's ruin w_k = k/N (fair) or (1 − r^k)/(1 − r^N).

As a transfer task, a screening programme tests for a condition that affects 1 in 500 people, using a test that detects 95% of cases and gives a false positive 2% of the time. Find the chance that a person who tests positive has the condition, then the chance after a second, independent positive test. Then model a two-stage policy that retests only the positives, and find the fraction of the population retested and the overall rate of missed cases. The next lesson studies the case where knowing B tells you nothing about A: independence.
