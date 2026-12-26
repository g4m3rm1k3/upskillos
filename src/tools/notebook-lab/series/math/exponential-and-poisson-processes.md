# Exponential waiting times and Poisson processes

Radioactive atoms decay, customers arrive at a shop, requests reach a web server and earthquakes strike, all at moments that look random: no pattern says when the next one will come. The simplest model for such events is the **Poisson process**, in which events happen independently at a constant average rate λ. It ties together two distributions. The number of events in a window of length t is [Poisson](#/notebook-lab?lesson=math-discrete-distributions) with mean λt, and the waiting time between events is **exponential** with mean 1/λ. The model is the starting point for queueing theory, reliability engineering and the analysis of networks.

This lesson builds the Poisson process from its gaps and checks its counts. It shows that the exponential distribution is memoryless, and uses that to compute half-lives. It explains the **inspection paradox**, why the bus you wait for seems to come less often than the timetable says, combines and splits processes, and finds which of several competing events happens first. It ends with the simplest queue, a single server with random arrivals, and shows why waiting times explode as the server gets busy.

Prerequisites: [continuous distributions and densities](#/notebook-lab?lesson=math-continuous-distributions) and [discrete distributions](#/notebook-lab?lesson=math-discrete-distributions). Run the demos in order: the first one imports the libraries the rest use.

## 1. The exponential distribution and half-lives

If events happen at rate λ, the chance of no event in a time t is the Poisson probability of zero events, e^(−λt). That is P(T > t) for the waiting time T until the next event, so T has density λe^(−λt) for t ≥ 0: the **exponential distribution**, with mean 1/λ and standard deviation also 1/λ. Like its discrete cousin the geometric, it is **memoryless**: P(T > s + t | T > s) = e^(−λt) = P(T > t). An atom that has survived a thousand years is no closer to decaying than a new one.

Memorylessness is why radioactive decay has a **half-life**: the time t½ at which half of any sample remains, e^(−λt½) = ½, so t½ = ln 2/λ. It is the same for a fresh sample and for one that has already decayed for centuries. Carbon-14 has a half-life of 5,730 years; measuring the fraction remaining in a sample dates it.

::: math
\[ P(T > t) = e^{-\lambda t}, \quad f(t) = \lambda e^{-\lambda t}, \quad E[T] = \frac1\lambda, \quad t_{1/2} = \frac{\ln 2}\lambda, \quad P(T > s + t \mid T > s) = P(T > t) \]
In code: simulate the decay times of 100,000 carbon-14 atoms, check the fraction left after one and two half-lives, check memorylessness among atoms that survive 5,000 years, and date a sample with 30% of its carbon-14 left.
:::

Predict before running: a sample has 30% of its original carbon-14. Is it older or younger than two half-lives (11,460 years)?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(23)
half_life = 5730.0
lam = math.log(2) / half_life
decay = rng.exponential(1 / lam, 100_000)
print(f"rate {lam:.3e} per year, mean lifetime {1 / lam:,.0f} years")
for k in (1, 2):
    print(f"left after {k} half-lives: {np.mean(decay > k * half_life):.4f} (exact {0.5 ** k})")
old = decay[decay > 5000] - 5000
print(f"atoms surviving 5000 years: {len(old):,}; fraction of those lasting a further half-life {np.mean(old > half_life):.4f}")
age = -math.log(0.30) / lam
print(f"30% remaining -> age {age:,.0f} years")
```

```output
rate 1.210e-04 per year, mean lifetime 8,267 years
left after 1 half-lives: 0.5001 (exact 0.5)
left after 2 half-lives: 0.2509 (exact 0.25)
atoms surviving 5000 years: 54,631; fraction of those lasting a further half-life 0.5021
30% remaining -> age 9,953 years
```

The mean lifetime of a carbon-14 atom is about 8,267 years, longer than the half-life, because the exponential has a long right tail. Half the simulated atoms survive one half-life and a quarter survive two. Of the atoms still present after 5,000 years, about half survive a further 5,730 years, exactly like new atoms. A sample with 30% left is about 9,950 years old, younger than two half-lives, since two half-lives would leave 25%.

::: challenge Half-lives [easy]
Write `fraction_left(t, half_life)` returning the expected fraction of a radioactive sample remaining after time t, and `age_from_fraction(f, half_life)` returning the age of a sample with fraction f remaining.
```python starter
def fraction_left(t, half_life):
    return max(0.0, 1 - t / (2 * half_life))
def age_from_fraction(f, half_life):
    return 2 * half_life * (1 - f)
```
```python solution
def fraction_left(t, half_life):
    return 0.5 ** (t / half_life)
def age_from_fraction(f, half_life):
    return half_life * math.log(1 / f) / math.log(2)
```
```python test
assert abs(fraction_left(5730, 5730) - 0.5) < 1e-12, "One half-life."
assert abs(fraction_left(3 * 5730, 5730) - 0.125) < 1e-12, "Three half-lives."
assert abs(age_from_fraction(0.30, 5730) - age) < 1e-6, "The 30% sample."
assert abs(age_from_fraction(fraction_left(1234, 8.02), 8.02) - 1234) < 1e-6, "Iodine-131: the two functions invert each other."
"SUCCESS: You worked with half-lives."
```
Hint: The fraction is (1/2)^(t/t½); solve that for t with logarithms.
:::

## 2. Building a Poisson process from its gaps

A Poisson process can be simulated by adding up exponential gaps: the first event at T₁, the second at T₁ + T₂, and so on, with each Tᵢ exponential with mean 1/λ. The counts in any window then come out Poisson, the counts in non-overlapping windows are independent, and given that n events happened in a window, their positions are scattered uniformly, as if thrown at random. Each of these three descriptions defines the same process.

That last property gives a check for whether real events are Poisson. Earthquakes, for instance, are not: aftershocks cluster after large quakes, so counts in short windows are overdispersed. Web requests are close to Poisson over a few seconds but not over a day, because the rate changes with the time of day.

::: math
\[ S_n = T_1 + \cdots + T_n,\ T_i \sim \text{Exp}(\lambda) \implies N(t) = \#\{n : S_n \le t\} \sim \text{Poisson}(\lambda t) \]
In code: simulate a process with rate 4 per minute for 10,000 minutes by summing exponential gaps; count events in each minute and compare the counts with the Poisson(4) distribution; check the variance-to-mean ratio and that counts in neighbouring minutes are uncorrelated.
:::

Predict before running: what fraction of the minutes contain no events at all?

```python type
rate, minutes = 4.0, 10_000
gaps = rng.exponential(1 / rate, int(rate * minutes * 1.2))
times = np.cumsum(gaps)
times = times[times < minutes]
counts = np.bincount(times.astype(int), minlength=minutes)
print(f"events {len(times):,}; mean per minute {counts.mean():.3f}, variance {counts.var():.3f}")
for k in range(0, 9, 2):
    print(f"  minutes with {k} events: {np.mean(counts == k):.4f}, Poisson {stats.poisson.pmf(k, rate):.4f}")
print(f"correlation of counts in neighbouring minutes: {np.corrcoef(counts[:-1], counts[1:])[0, 1]:+.4f}")
print(f"mean gap {gaps.mean():.4f} min; sd of gaps {gaps.std():.4f} min")
```

```output
events 40,027; mean per minute 4.003, variance 4.055
  minutes with 0 events: 0.0179, Poisson 0.0183
  minutes with 2 events: 0.1489, Poisson 0.1465
  minutes with 4 events: 0.1878, Poisson 0.1954
  minutes with 6 events: 0.1058, Poisson 0.1042
  minutes with 8 events: 0.0299, Poisson 0.0298
correlation of counts in neighbouring minutes: -0.0246
mean gap 0.2493 min; sd of gaps 0.2493 min
```

Summing exponential gaps produces about 40,000 events, with mean and variance per minute both close to 4, as a Poisson count requires. The fraction of minutes with exactly k events matches the Poisson pmf: about 1.8% of minutes are empty, e⁻⁴. Counts in neighbouring minutes are essentially uncorrelated (the sample correlation, −0.02, is within sampling noise of zero). The gaps have mean and standard deviation both about a quarter of a minute: for an exponential they are equal.

## 3. The inspection paradox

Buses arrive as a Poisson process, on average every 10 minutes. You arrive at the stop at a random time. How long do you expect to wait? It is tempting to say 5 minutes, half the average gap. But by memorylessness, your wait is exponential with mean 10 minutes, the full average gap, whatever happened before you arrived. And the time since the last bus is also about 10 minutes, so the gap you land in averages 20 minutes, twice the average gap.

This is the **inspection paradox**: sampling a gap by arriving at a random time favours long gaps, because a long gap covers more of the clock and is more likely to contain your arrival. It appears everywhere: the class you sample by picking a random student is larger than the average class, the friend you pick at random has more friends than you, and the light bulb in service when you look has a longer life than average. It does not depend on the process being Poisson, only on gaps varying in length.

::: math
\[ E[\text{gap containing a random time}] = \frac{E[G^2]}{E[G]} = E[G] + \frac{\operatorname{Var}(G)}{E[G]} \quad \Big(= \frac2\lambda \text{ for exponential gaps}\Big) \]
In code: simulate Poisson buses every 10 minutes on average over 1,000,000 minutes; drop 100,000 passengers at random times and compute their average wait and the average length of the gap they fall into; repeat for buses with gaps uniform between 5 and 15 minutes.
:::

Predict before running: for buses whose gaps are uniform between 5 and 15 minutes (mean 10), what is a random passenger's average wait?

```python type
def waits_for(gaps, n_pass=100_000):
    arrivals = np.cumsum(gaps)
    T = arrivals[-1]
    t = rng.uniform(0, T * 0.99, n_pass)
    idx = np.searchsorted(arrivals, t)
    prev = np.where(idx > 0, arrivals[idx - 1], 0.0)
    return (arrivals[idx] - t).mean(), (arrivals[idx] - prev).mean()
for name, gaps in (("Poisson buses", rng.exponential(10, 100_000)), ("uniform 5-15 min gaps", rng.uniform(5, 15, 100_000))):
    w, g = waits_for(gaps)
    formula = (gaps ** 2).mean() / gaps.mean()
    print(f"{name:22s}: mean gap {gaps.mean():.2f}; passenger's mean wait {w:.2f}; gap they land in {g:.2f} (E[G^2]/E[G] = {formula:.2f})")
```

```output
Poisson buses         : mean gap 9.99; passenger's mean wait 10.00; gap they land in 20.02 (E[G^2]/E[G] = 20.06)
uniform 5-15 min gaps : mean gap 10.02; passenger's mean wait 5.41; gap they land in 10.84 (E[G^2]/E[G] = 10.85)
```

With Poisson buses, a random passenger waits about 10 minutes on average and lands in a gap averaging about 20 minutes, twice the timetable's average gap. With gaps between 5 and 15 minutes, the passenger waits about 5.4 minutes, a little more than half the mean gap, and lands in a gap averaging about 10.8 minutes, as E[G²]/E[G] predicts. Regular service shortens waits even with the same number of buses, which is why bus companies try to keep them evenly spaced.

## 4. Combining, splitting and competing

Poisson processes combine and split cleanly. **Superposition**: merging independent Poisson processes with rates λ₁ and λ₂ gives a Poisson process with rate λ₁ + λ₂: calls from two regions arriving at one call centre. **Thinning**: keeping each event of a rate-λ process independently with probability p gives a Poisson process with rate pλ, and the discarded events form an independent one with rate (1 − p)λ.

Superposition also answers **competing risks**. If two independent events have exponential waiting times with rates λ₁ and λ₂, the first to happen comes at the minimum of the two times, which is exponential with rate λ₁ + λ₂, and the chance that event 1 wins is λ₁/(λ₁ + λ₂). A machine with three independent failure modes at rates 1, 2 and 7 per thousand hours fails at a total rate of 10 per thousand hours, and 70% of failures are of the third kind. Maintenance plans are built from exactly this arithmetic.

::: math
\[ \min(T_1, \dots, T_k) \sim \text{Exp}(\lambda_1 + \cdots + \lambda_k), \qquad P(T_j \text{ is the minimum}) = \frac{\lambda_j}{\lambda_1 + \cdots + \lambda_k} \]
In code: simulate 200,000 machines with three exponential failure modes (rates 1, 2 and 7 per 1000 hours); check the mean time to first failure, the fraction failing by each mode, and the memoryless check that the winning mode is independent of when the failure happens.
:::

Predict before running: among machines that fail in their first 20 hours, what fraction fail by the third mode?

```python type
rates = np.array([1.0, 2.0, 7.0]) / 1000
T = rng.exponential(1 / rates, (200_000, 3))
first = T.min(axis=1)
mode = T.argmin(axis=1)
print(f"mean time to first failure {first.mean():.1f} h (exact {1 / rates.sum():.1f} h)")
for j in range(3):
    print(f"  mode {j + 1}: fraction {np.mean(mode == j):.4f} (exact {rates[j] / rates.sum():.2f})")
early = first < 20
print(f"failing within 20 h: {early.mean():.4f}; of those, fraction mode 3 {np.mean(mode[early] == 2):.4f}")
print(f"failing after 200 h: fraction mode 3 {np.mean(mode[first > 200] == 2):.4f}")
```

```output
mean time to first failure 100.0 h (exact 100.0 h)
  mode 1: fraction 0.1004 (exact 0.10)
  mode 2: fraction 0.2000 (exact 0.20)
  mode 3: fraction 0.6997 (exact 0.70)
failing within 20 h: 0.1827; of those, fraction mode 3 0.6953
failing after 200 h: fraction mode 3 0.6990
```

The machines fail on average after 100 hours, the reciprocal of the total rate, 0.01 per hour, and the three modes account for 10%, 20% and 70% of failures, matching λⱼ/Σλ. Among machines that fail in the first 20 hours, 70% fail by the third mode, and among those lasting more than 200 hours also 70%: for exponential lifetimes, which mode wins is independent of when the failure occurs. That stops being true when failure rates change with age, which is why real reliability models use distributions like the Weibull.

::: challenge Competing failure modes [medium]
Write `first_failure(rates, t)` returning a pair: the probability that the first failure happens before time t, and a list of the probabilities that each mode is the cause of the first failure.
```python starter
def first_failure(rates, t):
    return 1 - math.exp(-max(rates) * t), [1 / len(rates)] * len(rates)
```
```python solution
def first_failure(rates, t):
    total = sum(rates)
    return 1 - math.exp(-total * t), [r / total for r in rates]
```
```python test
_p, _shares = first_failure([0.001, 0.002, 0.007], 100)
assert abs(_p - (1 - math.exp(-1))) < 1e-12, "Total rate 0.01 per hour for 100 hours."
assert all(abs(a - b) < 1e-12 for a, b in zip(_shares, [0.1, 0.2, 0.7])), "Shares of the three modes."
assert abs(first_failure([0.5], 2)[0] - (1 - math.exp(-1))) < 1e-12, "A single mode."
"SUCCESS: You combined competing exponential risks."
```
Hint: The first failure is exponential with the total rate; each mode wins with probability equal to its share of the total.
:::

## 5. A single-server queue

Customers arrive at a counter as a Poisson process with rate λ and are served one at a time, with exponential service times of rate μ: the **M/M/1 queue**. The ratio ρ = λ/μ, the **utilisation**, is the fraction of time the server is busy. If ρ < 1 the queue settles down, and queueing theory gives the average time a customer spends in the system, waiting plus being served: W = 1/(μ − λ). The number in the system averages L = ρ/(1 − ρ). These two are linked by **Little's law**, L = λW, which holds for almost any queue.

The formula shows something that surprises managers: waiting times grow without limit as utilisation approaches 100%. A server busy 50% of the time gives an average time in the system of 2 service times; at 90% it is 10; at 99% it is 100. Running staff, machines or computers close to full capacity guarantees long queues, because random arrivals bunch up and lost idle time can never be recovered. The demo simulates the queue directly using the **Lindley recursion**: each customer's waiting time is the previous customer's waiting time plus their service time minus the gap between arrivals, or zero if that is negative.

::: math
\[ \rho = \frac\lambda\mu, \qquad W = \frac1{\mu - \lambda}, \qquad L = \frac\rho{1 - \rho} = \lambda W; \qquad W^q_{n+1} = \max(0,\ W^q_n + S_n - A_{n+1}) \]
In code: simulate 400,000 customers through an M/M/1 queue with service rate 1 per minute and arrival rates giving utilisation 0.5, 0.8, 0.9 and 0.95; compare the average time in the system with 1/(μ − λ), and check Little's law.
:::

Predict before running: when utilisation rises from 80% to 95%, by what factor does the average time in the system grow?

```python type
mu_s = 1.0
def simulate_mm1(lam, mu, n=400_000):
    A = rng.exponential(1 / lam, n)
    S = rng.exponential(1 / mu, n)
    Wq = np.zeros(n)
    for i in range(1, n):
        Wq[i] = max(0.0, Wq[i - 1] + S[i - 1] - A[i])
    return Wq + S, A, S
for rho in (0.5, 0.8, 0.9, 0.95):
    lam = rho * mu_s
    W, A, S = simulate_mm1(lam, mu_s)
    total_time = A.sum()
    L_time_avg = W.sum() / total_time
    print(f"rho {rho:.2f}: mean time in system simulated {W.mean():6.2f} min, formula {1 / (mu_s - lam):6.2f}; L = lambda W {lam * W.mean():6.2f}, time-average {L_time_avg:6.2f}")
```

```output
rho 0.50: mean time in system simulated   2.00 min, formula   2.00; L = lambda W   1.00, time-average   1.00
rho 0.80: mean time in system simulated   4.94 min, formula   5.00; L = lambda W   3.95, time-average   3.96
rho 0.90: mean time in system simulated  10.20 min, formula  10.00; L = lambda W   9.18, time-average   9.17
rho 0.95: mean time in system simulated  21.90 min, formula  20.00; L = lambda W  20.80, time-average  20.80
```

At 50% utilisation customers spend about 2 minutes in the system, at 80% about 5, at 90% about 10 and at 95% about 22, against the formula's 2, 5, 10 and 20. Going from 80% to 95% busy, an increase in workload of less than a fifth, quadruples the time in the system. The simulated averages drift further from the formula at high utilisation, because long busy periods make the queue's history matter for a long time. Little's law holds throughout: the average number in the system equals the arrival rate times the average time spent there.

## Reference: exponential and Poisson processes

- Exponential: P(T > t) = e^(−λt), mean = sd = 1/λ; memoryless; half-life ln 2/λ.
- Poisson process: exponential gaps ⇔ Poisson counts in windows ⇔ uniform positions given the count; independent counts in disjoint windows.
- Inspection paradox: the gap containing a random time has mean E[G²]/E[G] (2/λ for Poisson); regularity shortens waits.
- Superposition adds rates; thinning multiplies by p; min of exponentials has rate Σλ, mode j wins with λⱼ/Σλ.
- M/M/1: ρ = λ/μ, W = 1/(μ − λ), L = ρ/(1 − ρ) = λW (Little's law); waits explode as ρ → 1.

As a transfer task, a help desk receives 30 calls an hour, and each call takes on average 1.8 minutes, exponentially distributed. Find the utilisation and the average time a caller spends waiting before being answered with one agent. Then model two agents sharing one queue by simulation (each free agent takes the next caller), and compare the waiting time with two separate queues of half the traffic each. The next lesson studies how two random quantities vary together: joint distributions and covariance.
