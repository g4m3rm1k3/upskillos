# Entropy and information

How much information is in a message? In 1948 Claude Shannon answered with a number that does not depend on what the message means: an outcome with probability p carries −log₂ p **bits** of surprise, and a source's **entropy** is its average surprise. A fair coin toss carries 1 bit, a fair die 2.58 bits, and a biased coin that almost always lands heads carries much less, because its outcome is rarely news. Entropy turns out to be exactly the number of yes/no questions needed on average to identify an outcome, the number of bits per symbol that any compression scheme must use, and, through mutual information, the amount one quantity tells you about another. It is also, up to a constant, the entropy of thermodynamics.

This lesson computes entropy for coins, dice and the letters of a text and plays the questions game; sees why long random sequences are almost all "typical", the fact behind compression; measures how much one variable tells about another with **mutual information** and finds the capacity of a noisy channel; meets **relative entropy** (KL divergence) and cross-entropy, the price of believing the wrong probabilities and the loss function of classifiers; and finds the distributions with the most entropy under constraints, among them the normal distribution.

Prerequisites: [counting possibilities](#/notebook-lab?lesson=math-counting-possibilities), [joint distributions](#/notebook-lab?lesson=math-joint-distributions), [Lagrange multipliers](#/notebook-lab?lesson=math-lagrange-multipliers) and [logarithms](#/notebook-lab?lesson=math-logarithms). Run the demos in order: the first one imports the libraries the rest use.

## 1. Surprise and entropy

An outcome of probability p has **information content** −log₂ p bits. A certain event carries 0 bits, a fair coin's outcome 1 bit, and an outcome with probability 1/8 carries 3 bits, since it is as surprising as three heads in a row. Information from independent events adds, because their probabilities multiply and logarithms turn products into sums. The **entropy** H(X) = −Σ p(x) log₂ p(x) is the average information per outcome. It is 0 when one outcome is certain, and largest, log₂ n, when all n outcomes are equally likely. The binary entropy function H(p) for a coin with probability p of heads rises from 0 to 1 bit at p = ½ and falls back. Entropy also counts questions. If the probabilities are powers of ½, a strategy that keeps splitting the remaining probability in half identifies the outcome with exactly H yes/no questions on average, and no strategy can do better.

::: math
\[ I(x) = -\log_2 p(x), \qquad H(X) = -\sum_x p(x) \log_2 p(x), \qquad 0 \le H(X) \le \log_2 n, \qquad H(p) = -p\log_2 p - (1-p)\log_2(1-p) \]
In code: compute the entropy of coins, dice and the letters of the Zen of Python (built into Python as the module `this`); simulate the questions game for a source with probabilities ½, ¼, ⅛, ⅛; and plot the binary entropy function.
:::

Predict before running: the 26 letters are not equally common in English. What will their entropy be, compared with log₂ 26 ≈ 4.70 bits for equally likely letters?

```python type
import io
import math
import codecs
import contextlib
import random
from collections import Counter
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

def entropy(probs):
    probs = np.asarray(probs, dtype=float)
    probs = probs[probs > 0]
    return float(-(probs * np.log2(probs)).sum())

with contextlib.redirect_stdout(io.StringIO()):
    import this
zen = codecs.decode(this.s, "rot13")
letters = [ch for ch in zen.lower() if ch.isalpha()]
freq = Counter(letters)
p_letters = np.array([freq[ch] for ch in sorted(freq)]) / len(letters)
rows = [
    {"source": "fair coin", "H (bits)": entropy([0.5, 0.5]), "log2 n": 1.0},
    {"source": "coin, P(heads) = 0.9", "H (bits)": entropy([0.9, 0.1]), "log2 n": 1.0},
    {"source": "fair die", "H (bits)": entropy([1 / 6] * 6), "log2 n": math.log2(6)},
    {"source": "loaded die (six half the time)", "H (bits)": entropy([0.1] * 5 + [0.5]), "log2 n": math.log2(6)},
    {"source": f"letters of the Zen of Python ({len(letters)} letters)", "H (bits)": entropy(p_letters), "log2 n": math.log2(26)},
]
print(pd.DataFrame(rows).round(3).to_string(index=False))
print("most common letters:", freq.most_common(6), "  rarest:", freq.most_common()[-4:])

source = {"A": 0.5, "B": 0.25, "C": 0.125, "D": 0.125}
questions = {"A": 1, "B": 2, "C": 3, "D": 3}       # "Is it A?", then "Is it B?", then "Is it C?"
rng = random.Random(0)
draws = rng.choices(list(source), weights=list(source.values()), k=100_000)
print(f"\nquestions game: average questions {np.mean([questions[x] for x in draws]):.4f};  entropy {entropy(list(source.values())):.4f} bits;"
      f"  asking 'is it in the first half of A-D?' twice always takes 2")

ps = np.linspace(0.001, 0.999, 500)
fig, ax = plt.subplots(figsize=(6, 3.5))
ax.plot(ps, [entropy([p, 1 - p]) for p in ps], color="tab:blue")
for p in (0.1, 0.5, 0.9):
    ax.plot(p, entropy([p, 1 - p]), "o", color="tab:red")
    ax.annotate(f"H({p}) = {entropy([p, 1 - p]):.3f}", (p, entropy([p, 1 - p])), textcoords="offset points", xytext=(5, -15))
ax.set_xlabel("probability of heads p"); ax.set_ylabel("entropy (bits)"); ax.set_title("Binary entropy function")
plt.tight_layout(); plt.show()
```

```output
                                    source  H (bits)  log2 n
                                 fair coin     1.000   1.000
                      coin, P(heads) = 0.9     0.469   1.000
                                  fair die     2.585   2.585
            loaded die (six half the time)     2.161   2.585
letters of the Zen of Python (677 letters)     4.117   4.700
most common letters: [('e', 92), ('t', 79), ('i', 53), ('a', 53), ('s', 46), ('o', 43)]   rarest: [('v', 5), ('w', 4), ('k', 2), ('z', 1)]

questions game: average questions 1.7505;  entropy 1.7500 bits;  asking 'is it in the first half of A-D?' twice always takes 2
```

A fair coin carries 1 bit and a coin that lands heads 90% of the time only 0.469 bits, less than half, since most tosses tell you what you expected. A fair die carries log₂ 6 ≈ 2.585 bits, and a die that shows six half the time carries 2.161. The letters of the Zen of Python have an entropy of about 4.1 bits, well below the 4.70 bits of 26 equally likely letters, because e, t, i and a are common while k appears only twice and z once in its 677 letters. In the questions game, asking "Is it A?", then "Is it B?", then "Is it C?" takes 1, 2 or 3 questions, 1.75 on average, which matches the entropy of 1.75 bits exactly. Asking two halving questions about the four letters equally would always take 2. A good strategy spends fewer questions on likely outcomes, exactly −log₂ p of them. The curve shows that entropy is symmetric and concave, flat near ½ and steep near 0 and 1: a slightly biased coin is almost as unpredictable as a fair one.

::: challenge Entropy in bits [easy]
Write `entropy_bits(probs)` returning −Σ p log₂ p for a list of probabilities that sum to 1, treating terms with p = 0 as 0.
```python starter
def entropy_bits(probs):
    return math.log2(len(probs))
```
```python solution
def entropy_bits(probs):
    return -sum(p * math.log2(p) for p in probs if p > 0)
```
```python test
import math as _math
assert abs(entropy_bits([0.5, 0.5]) - 1) < 1e-12 and abs(entropy_bits([1.0])) < 1e-12, "A fair coin and a certainty."
assert abs(entropy_bits([0.5, 0.25, 0.125, 0.125]) - 1.75) < 1e-12, "The questions-game source."
assert abs(entropy_bits([0.9, 0.1]) - 0.4689955935892812) < 1e-9, "A biased coin."
assert abs(entropy_bits([0.5, 0.5, 0.0]) - 1) < 1e-12, "Zero-probability outcomes add nothing."
"SUCCESS: You computed entropy."
```
Hint: skip zero probabilities, because p log p tends to 0 as p tends to 0, while `math.log2(0)` raises an error.
:::

## 2. Typical sequences

Why is entropy the right measure of how many bits a source needs? Consider a long sequence of n tosses of a coin with P(heads) = 0.1. There are 2ⁿ possible sequences, but they are far from equally likely. The **asymptotic equipartition property** says that, for large n, the sequence that actually appears almost always has probability close to 2^{−nH}. Its average surprise per toss, −(1/n) log₂ p(x₁, …, xₙ), is an average of n independent surprises, so by the law of large numbers it is close to H. The **typical set** of such sequences therefore contains nearly all the probability, and it has only about 2^{nH} members. To record which sequence occurred, it suffices to number the typical ones, which takes about nH bits instead of n. With H = 0.469, that is less than half. This is Shannon's **source coding theorem**: about H bits per symbol are enough on average, and no lossless code can use fewer.

::: math
\[ -\frac{1}{n} \log_2 p(X_1, \dots, X_n) \to H(X), \qquad |T_\varepsilon^{(n)}| \approx 2^{nH}, \qquad P(T_\varepsilon^{(n)}) \to 1 \]
In code: sample sequences of 100, 1,000 and 10,000 tosses of a coin with P(heads) = 0.1 and look at the spread of their surprise per toss; then compute exactly, with binomial coefficients, how much probability the typical set holds and what fraction of all 2ⁿ sequences it contains.
:::

Predict before running: for n = 1,000 tosses of this coin, the typical set holds most of the probability. What fraction of all 2¹⁰⁰⁰ sequences does it contain?

```python type
p, H = 0.1, entropy([0.1, 0.9])
rng2 = np.random.default_rng(1)
rows = []
for n in (100, 1000, 10000):
    k = rng2.binomial(n, p, size=5000)                   # number of heads in each sampled sequence
    surprise = -(k * np.log2(p) + (n - k) * np.log2(1 - p)) / n
    rows.append({"n": n, "mean surprise per toss": surprise.mean(), "sd": surprise.std(), "share within 0.05 of H": (abs(surprise - H) < 0.05).mean()})
print(f"H = {H:.4f} bits per toss")
print(pd.DataFrame(rows).round(4).to_string(index=False))

eps = 0.05
print()
for n in (100, 1000, 10000):
    prob_typ, log_count = 0.0, []
    for k in range(n + 1):
        s = -(k * math.log2(p) + (n - k) * math.log2(1 - p)) / n
        if abs(s - H) < eps:
            log_c = math.lgamma(n + 1) - math.lgamma(k + 1) - math.lgamma(n - k + 1)
            prob_typ += math.exp(log_c + k * math.log(p) + (n - k) * math.log(1 - p))
            log_count.append(log_c / math.log(2))
    total_log2 = max(log_count) + math.log2(sum(2 ** (c - max(log_count)) for c in log_count))
    print(f"n = {n:5d}: typical set holds {prob_typ:.4f} of the probability; it has 2^{total_log2:.0f} members = 2^({total_log2 / n:.3f} n),"
          f" a fraction 2^{total_log2 - n:.0f} of all 2^{n} sequences")
most_likely = n * math.log2(1 - p)
print(f"the single most likely sequence (all tails) has probability 2^{most_likely:.0f} for n = {n}, yet sequences with no heads at all essentially never occur")
```

```output
H = 0.4690 bits per toss
    n  mean surprise per toss     sd  share within 0.05 of H
  100                  0.4683 0.0949                  0.3768
 1000                  0.4688 0.0301                  0.8946
10000                  0.4690 0.0094                  1.0000

n =   100: typical set holds 0.3822 of the probability; it has 2^47 members = 2^(0.472 n), a fraction 2^-53 of all 2^100 sequences
n =  1000: typical set holds 0.8980 of the probability; it has 2^510 members = 2^(0.510 n), a fraction 2^-490 of all 2^1000 sequences
n = 10000: typical set holds 1.0000 of the probability; it has 2^5163 members = 2^(0.516 n), a fraction 2^-4837 of all 2^10000 sequences
the single most likely sequence (all tails) has probability 2^-1520 for n = 10000, yet sequences with no heads at all essentially never occur
```

The surprise per toss of sampled sequences clusters around H = 0.469, and the spread shrinks like 1/√n: at 100 tosses only 38% of the sequences fall within 0.05 of H, at 1,000 tosses 89%, and at 10,000 tosses all of them. The exact counts tell the same story. For n = 1,000 the typical set holds about 90% of the probability, yet it has only about 2^{510} = 2^{0.51n} members, a fraction of roughly 2^{−490} of all sequences, so a vanishingly small corner of the possibilities contains nearly everything that ever happens. Numbering only the typical sequences takes about 510 bits instead of 1,000. The exponent is 0.51 rather than H = 0.469 because most members of the set sit near its upper edge, H + ε = 0.519; letting ε shrink as n grows brings the count down to 2^{nH}. The last line resolves an apparent paradox. The single most likely sequence, all tails, is not typical. It is more probable than any typical sequence, but there is only one of it, while the typical sequences with about 100 heads are astronomically numerous. Typical is about the mass of the set, not the probability of its members.

## 3. Mutual information and channels

For two random variables, the **joint entropy** H(X, Y) measures the uncertainty in the pair and the **conditional entropy** H(Y | X) the uncertainty left in Y once X is known. The chain rule says H(X, Y) = H(X) + H(Y | X): first learn X, then what remains of Y. The **mutual information** I(X; Y) = H(Y) − H(Y | X) is how much knowing X reduces uncertainty about Y. It is symmetric, never negative, and 0 exactly when X and Y are independent. A noisy **channel** turns an input X into an output Y. The **binary symmetric channel** flips each bit with probability f. Its **capacity**, the largest mutual information over all input distributions, is 1 − H(f) bits per use, and Shannon's channel coding theorem says that information can be sent reliably at any rate below capacity, by coding, and at no rate above it. Processing can only lose information: if X → Y → Z, then I(X; Z) ≤ I(X; Y), the **data processing inequality**.

::: math
\[ H(X, Y) = H(X) + H(Y \mid X), \qquad I(X; Y) = H(X) + H(Y) - H(X, Y) \ge 0, \qquad C_{\text{BSC}} = \max_{P_X} I(X; Y) = 1 - H(f) \]
In code: compute entropies and mutual information for a joint table of weather and umbrellas; scan input distributions for a binary symmetric channel with f = 0.11 and compare the best with 1 − H(f); and check the data processing inequality for one, two and three such channels in a row.
:::

Predict before running: a channel that flips 11% of bits loses how much of its 1-bit capacity per use?

```python type
weather = ["sun", "cloud", "rain"]
joint = np.array([[0.40, 0.05],      # rows: weather; columns: umbrella no / yes
                  [0.15, 0.10],
                  [0.03, 0.27]])
pX, pY = joint.sum(axis=1), joint.sum(axis=0)
HX, HY, HXY = entropy(pX), entropy(pY), entropy(joint.ravel())
print(f"H(weather) = {HX:.3f}, H(umbrella) = {HY:.3f}, H(weather, umbrella) = {HXY:.3f}")
print(f"H(umbrella | weather) = {HXY - HX:.3f};  I(weather; umbrella) = {HX + HY - HXY:.3f} bits")
indep = np.outer(pX, pY)
print(f"if they were independent (same marginals): I = {HX + HY - entropy(indep.ravel()):.6f}")

def bsc_joint(q, f):
    return np.array([[(1 - q) * (1 - f), (1 - q) * f], [q * f, q * (1 - f)]])
def mutual_info(J):
    return entropy(J.sum(axis=1)) + entropy(J.sum(axis=0)) - entropy(J.ravel())
f = 0.11
qs = np.linspace(0.01, 0.99, 99)
I_q = [mutual_info(bsc_joint(q, f)) for q in qs]
print(f"\nBSC with f = {f}: best input P(1) = {qs[int(np.argmax(I_q))]:.2f}, capacity {max(I_q):.4f};  1 - H(f) = {1 - entropy([f, 1 - f]):.4f}")
print(f"with P(1) = 0.1 the channel carries only {mutual_info(bsc_joint(0.1, f)):.4f} bits per use")
for k in (1, 2, 3):
    f_k = (1 - (1 - 2 * f) ** k) / 2                     # k flips in series: net flip probability
    print(f"{k} channel(s) in a row: net flip probability {f_k:.4f}, I(input; output) = {1 - entropy([f_k, 1 - f_k]):.4f}")
```

```output
H(weather) = 1.539, H(umbrella) = 0.981, H(weather, umbrella) = 2.149
H(umbrella | weather) = 0.610;  I(weather; umbrella) = 0.372 bits
if they were independent (same marginals): I = 0.000000

BSC with f = 0.11: best input P(1) = 0.50, capacity 0.5001;  1 - H(f) = 0.5001
with P(1) = 0.1 the channel carries only 0.1974 bits per use
1 channel(s) in a row: net flip probability 0.1100, I(input; output) = 0.5001
2 channel(s) in a row: net flip probability 0.1958, I(input; output) = 0.2866
3 channel(s) in a row: net flip probability 0.2627, I(input; output) = 0.1692
```

Weather carries 1.54 bits of uncertainty and the umbrella 0.98. Knowing the weather cuts the umbrella's uncertainty from 0.98 to 0.61 bits, so the mutual information is 0.37 bits. With the same marginal frequencies but independence, the mutual information is 0 to rounding error. The binary symmetric channel that flips 11% of bits carries at most 0.5 bits per use, reached with equally likely inputs and equal to 1 − H(0.11), so the noise costs half the capacity. Shannon's theorem says that codes can still deliver almost error-free data at nearly 0.5 bits per use, but no more. A skewed input, sending 1 only 10% of the time, wastes most of even that. Chaining channels shows the data processing inequality: two noisy links in a row flip about 20% of bits and carry less information than one, three carry less still, and no processing at the far end can recover what was lost.

::: challenge Mutual information [medium]
Write `mutual_information(joint)` for a joint probability table given as a list of rows (rows for X, columns for Y, entries summing to 1), returning I(X; Y) = H(X) + H(Y) − H(X, Y) in bits. Zero entries contribute nothing.
```python starter
def mutual_information(joint):
    return 0.0
```
```python solution
def mutual_information(joint):
    def H(ps):
        return -sum(p * math.log2(p) for p in ps if p > 0)
    px = [sum(row) for row in joint]
    py = [sum(col) for col in zip(*joint)]
    return H(px) + H(py) - H([p for row in joint for p in row])
```
```python test
assert abs(mutual_information([[0.5, 0.0], [0.0, 0.5]]) - 1.0) < 1e-12, "Y = X: one full bit."
assert abs(mutual_information([[0.25, 0.25], [0.25, 0.25]])) < 1e-12, "Independent: zero."
assert abs(mutual_information([[0.445, 0.055], [0.055, 0.445]]) - 0.5000) < 1e-3, "BSC with f = 0.11 and uniform input."
assert abs(mutual_information([[0.4, 0.05], [0.15, 0.1], [0.03, 0.27]]) - 0.3716) < 1e-3, "The weather table."
"SUCCESS: You computed mutual information."
```
Hint: the marginal of X is the row sums, the marginal of Y the column sums (`zip(*joint)` gives the columns).
:::

## 4. Relative entropy and cross-entropy

Suppose outcomes come from a distribution p but you believe they come from q. If you design your questions, or your code, for q, an outcome x costs −log₂ q(x) bits, and the average cost is the **cross-entropy** H(p, q) = −Σ p log₂ q. The excess over the best possible, H(p), is the **relative entropy** or **Kullback–Leibler divergence**, D(p ‖ q) = Σ p log₂ (p/q). **Gibbs' inequality** says it is never negative and is 0 only when q = p: believing the truth is always cheapest. It is not symmetric, so it is not a distance. Mutual information is itself a divergence, D(p(x, y) ‖ p(x)p(y)), measuring how far a joint distribution is from independence. Cross-entropy is also the **log loss** used to train classifiers. Averaged over outcomes, it is smallest when the predicted probabilities equal the true ones, so a classifier minimising it is pushed towards honest, **calibrated** probabilities rather than overconfident ones.

::: math
\[ H(p, q) = -\sum_x p(x) \log_2 q(x) = H(p) + D(p \,\|\, q), \qquad D(p \,\|\, q) = \sum_x p(x) \log_2 \frac{p(x)}{q(x)} \ge 0 \]
In code: check Gibbs' inequality on 10,000 random pairs of distributions; show the asymmetry of D for a fair and a biased coin; check that mutual information equals the divergence from independence for the weather table; and score three forecasters of an event with true probability 0.7 by their average log loss over 100,000 days.
:::

Predict before running: a forecaster says 95% every day for an event that happens 70% of the time. How many extra bits per day does the overconfidence cost compared with saying 70%?

```python type
def kl(p, q):
    p, q = np.asarray(p, float), np.asarray(q, float)
    mask = p > 0
    if np.any(q[mask] == 0):
        return math.inf
    return float((p[mask] * np.log2(p[mask] / q[mask])).sum())

rng4 = np.random.default_rng(4)
P = rng4.dirichlet(np.ones(5), size=10000)
Q = rng4.dirichlet(np.ones(5), size=10000)
divs = np.array([kl(a, b) for a, b in zip(P, Q)])
print(f"10,000 random pairs: smallest D(p||q) = {divs.min():.5f}; any negative: {bool((divs < 0).any())};  D(p||p) = {kl(P[0], P[0])}")
fair, biased = [0.5, 0.5], [0.9, 0.1]
print(f"D(fair || biased) = {kl(fair, biased):.4f} bits,  D(biased || fair) = {kl(biased, fair):.4f} bits,  D(fair || [1, 0]) = {kl(fair, [1, 0])}")
print(f"weather table: D(joint || product of marginals) = {kl(joint.ravel(), indep.ravel()):.4f} = I(weather; umbrella) = {HX + HY - HXY:.4f}")

true_p = 0.7
outcomes = rng4.random(100_000) < true_p
rows = []
for name, q in (("honest (says 0.70)", 0.70), ("overconfident (says 0.95)", 0.95), ("hedging (says 0.50)", 0.50), ("timid (says 0.60)", 0.60)):
    loss = -np.where(outcomes, np.log2(q), np.log2(1 - q)).mean()
    rows.append({"forecaster": name, "average log loss (bits)": loss, "H(p) + D(p||q)": entropy([true_p, 1 - true_p]) + kl([true_p, 1 - true_p], [q, 1 - q]),
                 "accuracy if 'yes' when q > 0.5": f"{(outcomes == (q > 0.5)).mean():.1%}" if q != 0.5 else "n/a"})
print(pd.DataFrame(rows).round(4).to_string(index=False))
```

```output
10,000 random pairs: smallest D(p||q) = 0.00135; any negative: False;  D(p||p) = 0.0
D(fair || biased) = 0.7370 bits,  D(biased || fair) = 0.5310 bits,  D(fair || [1, 0]) = inf
weather table: D(joint || product of marginals) = 0.3716 = I(weather; umbrella) = 0.3716
               forecaster  average log loss (bits)  H(p) + D(p||q) accuracy if 'yes' when q > 0.5
       honest (says 0.70)                   0.8850          0.8813                          69.7%
overconfident (says 0.95)                   1.3613          1.3484                          69.7%
      hedging (says 0.50)                   1.0000          1.0000                            n/a
        timid (says 0.60)                   0.9142          0.9125                          69.7%
```

Across 10,000 random pairs the divergence is never negative, and it is exactly 0 when a distribution is compared with itself. It is not symmetric: describing a fair coin with a model that expects heads 90% of the time costs 0.737 bits per toss, while the reverse mistake costs 0.531. Describing a fair coin with a model that says tails is impossible costs infinitely much, because the first tail is an event the model said could never happen. For the weather table, the divergence of the joint distribution from the product of its marginals equals the mutual information computed earlier, as it must. The forecasters show why cross-entropy is a good training loss. The honest forecaster's average log loss is lowest, 0.885 bits per day against a theoretical H(0.7) ≈ 0.881, and each other forecaster pays exactly the KL divergence on top. The overconfident one pays about 0.47 extra bits per day, even though "yes when above 0.5" makes it exactly as accurate as the honest one. Accuracy cannot tell them apart, but log loss can.

## 5. Maximum entropy

When only some facts about a distribution are known, which distribution should be assumed? The **principle of maximum entropy** says to choose the one with the largest entropy among those consistent with the facts, since it assumes nothing more. With no constraint beyond the possible values, it is the uniform distribution. Given a mean, Lagrange multipliers show that the answer has the form p(x) ∝ e^{βx}, the Gibbs or Boltzmann distribution of statistical physics, where β is fixed by the required mean. For continuous variables the **differential entropy** h(X) = −∫ f log₂ f dx plays the same role. Among all distributions with a given variance σ², the normal distribution has the largest, ½ log₂(2πeσ²). This is one reason the normal distribution appears so often: it is the least committal choice once the mean and spread are fixed. Differential entropy can be negative, as for a uniform distribution on an interval shorter than 1, since it measures uncertainty relative to a unit interval.

::: math
\[ \max H(p) \text{ s.t. } \sum_i p_i = 1,\ \sum_i x_i p_i = \mu \;\Rightarrow\; p_i \propto e^{\beta x_i}, \qquad h(\mathcal{N}(\mu, \sigma^2)) = \tfrac{1}{2}\log_2(2\pi e \sigma^2) \ge h(X) \text{ for any } X \text{ with variance } \sigma^2 \]
In code: find the maximum-entropy distribution on the faces of a die with mean 4.5 by solving for β with bisection, and compare its entropy with other distributions with that mean; then compare the differential entropies of a normal, a Laplace and a uniform distribution of variance 1, by formula and from samples.
:::

Predict before running: which has more entropy for a die with mean 4.5, the maximum-entropy distribution or one that puts probability ½ on each of 4 and 5?

```python type
faces = np.arange(1, 7)
def gibbs(beta):
    w = np.exp(beta * faces)
    return w / w.sum()
lo, hi = -5.0, 5.0
for _ in range(100):
    mid = (lo + hi) / 2
    lo, hi = (mid, hi) if gibbs(mid) @ faces < 4.5 else (lo, mid)
best = gibbs(lo)
print(f"beta = {lo:.4f}; maximum-entropy die with mean 4.5: {np.round(best, 4).tolist()}, mean {best @ faces:.4f}, H = {entropy(best):.4f} bits")
others = {"half 4, half 5": [0, 0, 0, 0.5, 0.5, 0], "half 3, half 6": [0, 0, 0.5, 0, 0, 0.5], "linear ramp": None}
ramp = -1 / 30 + faces / 17.5                # the straight-line distribution with mean 4.5
others["linear ramp"] = ramp.tolist()
for name, dist in others.items():
    print(f"  {name:15s}: mean {np.dot(dist, faces):.3f}, H = {entropy(dist):.4f} bits")
rng5 = np.random.default_rng(5)
random_best = 0.0
for _ in range(200_000 // 1000):
    D = rng5.dirichlet(np.ones(6), size=1000)
    ok = np.abs(D @ faces - 4.5) < 0.01
    if ok.any():
        random_best = max(random_best, max(entropy(d) for d in D[ok]))
print(f"  best of 200,000 random distributions with mean within 0.01 of 4.5: H = {random_best:.4f} bits")

def hist_entropy(samples, bins=400):
    counts, edges = np.histogram(samples, bins=bins)
    width = edges[1] - edges[0]
    dens = counts[counts > 0] / (len(samples) * width)
    return float(-(dens * np.log2(dens)).sum() * width)
n5 = 1_000_000
dists = {
    "normal": (rng5.normal(0, 1, n5), 0.5 * math.log2(2 * math.pi * math.e)),
    "Laplace": (rng5.laplace(0, 1 / math.sqrt(2), n5), math.log2(2 * math.e / math.sqrt(2))),
    "uniform": (rng5.uniform(-math.sqrt(3), math.sqrt(3), n5), math.log2(2 * math.sqrt(3))),
    "uniform on [0, 0.5]": (rng5.uniform(0, 0.5, n5), math.log2(0.5)),
}
print()
for name, (x, formula) in dists.items():
    print(f"{name:20s}: variance {x.var():.3f}, differential entropy formula {formula:+.4f}, from samples {hist_entropy(x):+.4f} bits")
```

```output
beta = 0.3710; maximum-entropy die with mean 4.5: [0.0544, 0.0788, 0.1142, 0.1654, 0.2398, 0.3475], mean 4.5000, H = 2.3279 bits
  half 4, half 5 : mean 4.500, H = 1.0000 bits
  half 3, half 6 : mean 4.500, H = 1.0000 bits
  linear ramp    : mean 4.500, H = 2.3015 bits
  best of 200,000 random distributions with mean within 0.01 of 4.5: H = 2.3267 bits

normal              : variance 0.999, differential entropy formula +2.0471, from samples +2.0458 bits
Laplace             : variance 0.997, differential entropy formula +1.9427, from samples +1.9418 bits
uniform             : variance 1.000, differential entropy formula +1.7925, from samples +1.7922 bits
uniform on [0, 0.5] : variance 0.021, differential entropy formula -1.0000, from samples -1.0003 bits
```

Bisection finds β ≈ 0.37, and the maximum-entropy die with mean 4.5 has probabilities rising smoothly by a constant factor e^β from face to face, with an entropy of 2.328 bits, not far below the 2.585 bits of a fair die. Putting probability ½ on each of 4 and 5 meets the same mean with only 1 bit of entropy, because it makes the strong extra claim that 1, 2, 3 and 6 never occur. A distribution whose probabilities rise in a straight line instead of by a constant factor comes close, at 2.302 bits, but falls short too, and the best of 200,000 random distributions with the right mean does not beat the exponential form. For continuous variables, all three distributions with variance 1 have differential entropies that match their formulas, estimated from a million samples each. The normal distribution's 2.047 bits is the largest, ahead of the Laplace's 1.943 and the uniform's 1.792. The uniform distribution on [0, ½] has differential entropy −1 bit, which shows that differential entropy is a relative measure, not a count of bits. The next lesson puts entropy to work: codes that compress data down to its entropy and codes that protect it against noise.

## Reference: entropy and information

- Information −log₂ p bits; entropy H = −Σ p log₂ p, between 0 and log₂ n; average number of yes/no questions.
- Typical sequences: −(1/n) log₂ p(X₁…Xₙ) → H; about 2^{nH} typical sequences carry almost all the probability; H bits per symbol suffice (source coding).
- H(X, Y) = H(X) + H(Y | X); I(X; Y) = H(X) + H(Y) − H(X, Y) ≥ 0, zero iff independent; BSC capacity 1 − H(f); processing never increases I.
- Cross-entropy H(p, q) = H(p) + D(p ‖ q); KL divergence ≥ 0, asymmetric; log loss rewards calibrated probabilities.
- Maximum entropy: uniform with no constraints, p ∝ e^{βx} with a mean, normal with a variance (h = ½ log₂ 2πeσ²).

As a transfer task, take a paragraph of text you wrote yourself, compute the entropy of its letters and of its words (as a distribution over the distinct words used), and compare the letter entropy with the Zen of Python's; then estimate how many bits per letter an ideal code for your paragraph would need, and check it after the next lesson with a real compressor. The next lesson is coding, compression and error correction.
