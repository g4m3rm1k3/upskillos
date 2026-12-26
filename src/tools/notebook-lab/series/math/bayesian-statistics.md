# Bayesian statistics

The methods of the last dozen lessons treat a parameter, such as a conversion rate or a regression slope, as a fixed unknown number. Probability statements are about the data: a 95% confidence interval is produced by a procedure that captures the true value in 95% of repeated samples, and a p-value is the probability of data this extreme if the null hypothesis were true. Neither says how probable it is that the parameter lies in a given range, which is usually what people want to know.

**Bayesian statistics** treats the unknown parameter itself as uncertain and describes that uncertainty with a probability distribution. A **prior** distribution expresses what is believed before the data; the **likelihood** says how probable the observed data are for each value of the parameter; [Bayes' theorem](#/notebook-lab?lesson=math-bayes-theorem) combines them into a **posterior** distribution, from which any question can be answered directly: the probability that the rate exceeds 5%, the probability that version B beats version A, or the distribution of next month's count.

The Bayes' theorem lesson computed posteriors on a grid. This lesson builds the tools used in practice: conjugate priors that make updating a matter of adding counts, credible intervals and their frequency behaviour, decisions from posterior probabilities, **shrinkage** when many related groups are estimated together, posterior **predictive** distributions, and Markov chain Monte Carlo for models with no closed form. Prerequisites: [Bayes' theorem](#/notebook-lab?lesson=math-bayes-theorem), [continuous distributions](#/notebook-lab?lesson=math-continuous-distributions) and [confidence intervals](#/notebook-lab?lesson=math-confidence-intervals). Run the demos in order: the first one imports the libraries the rest use.

## 1. Conjugate updating: the beta–binomial model

For a success probability p, the **beta distribution** Beta(a, b) is a convenient prior: its density is proportional to p^(a−1)(1 − p)^(b−1). The binomial likelihood of k successes in n trials is proportional to pᵏ(1 − p)^(n−k). Multiplying them gives another beta density: the posterior is Beta(a + k, b + n − k). A prior whose posterior stays in the same family is called **conjugate**. The prior's parameters act as **pseudo-counts**: Beta(a, b) behaves like a − 1 earlier successes and b − 1 earlier failures, or, for the posterior mean, like a successes in a + b trials.

The posterior mean (a + k)/(a + b + n) is a weighted average of the prior mean a/(a + b) and the observed proportion k/n, with weights a + b and n. As data accumulate, the data's weight grows and different priors converge. Updating one observation at a time gives exactly the same posterior as updating with all the data at once.

::: math
\[ p \sim \text{Beta}(a, b),\ k \mid p \sim \text{Bin}(n, p) \implies p \mid k \sim \text{Beta}(a + k,\ b + n - k), \qquad E[p \mid k] = \frac{a + b}{a + b + n}\cdot\frac{a}{a + b} + \frac{n}{a + b + n}\cdot\frac{k}{n} \]
In code: a new drug's response rate with a sceptical prior Beta(2, 8), a flat prior Beta(1, 1) and an optimistic prior Beta(8, 2); update each with the first 10, then 100, then 1,000 patients (true rate 0.35) and print the posterior means and 95% credible intervals; verify sequential and batch updating agree.
:::

Predict before running: after 1,000 patients, how far apart will the three posterior means be?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(195)
outcomes = (rng.random(1000) < 0.35).astype(int)
priors = {"sceptical Beta(2,8)": (2, 8), "flat Beta(1,1)": (1, 1), "optimistic Beta(8,2)": (8, 2)}
rows = []
for n in (0, 10, 100, 1000):
    k = int(outcomes[:n].sum())
    for name, (a, b) in priors.items():
        post = stats.beta(a + k, b + n - k)
        lo, hi = post.ppf([0.025, 0.975])
        rows.append({"n": n, "successes": k, "prior": name, "post mean": post.mean(), "95% low": lo, "95% high": hi})
print(pd.DataFrame(rows).round(3).to_string(index=False))
a, b = 1, 1
for y in outcomes[:100]:
    a, b = a + y, b + 1 - y
print(f"sequential update over 100 patients: Beta({a}, {b}); batch: Beta({1 + outcomes[:100].sum()}, {1 + 100 - outcomes[:100].sum()})")
grid = np.linspace(0, 1, 501)
for name, (a0, b0) in priors.items():
    k = outcomes[:10].sum()
    plt.plot(grid, stats.beta(a0 + k, b0 + 10 - k).pdf(grid), label=f"{name} after 10")
plt.xlabel("response rate p")
plt.legend()
plt.show()
```

```output
   n  successes                prior  post mean  95% low  95% high
   0          0  sceptical Beta(2,8)      0.200    0.028     0.482
   0          0       flat Beta(1,1)      0.500    0.025     0.975
   0          0 optimistic Beta(8,2)      0.800    0.518     0.972
  10          5  sceptical Beta(2,8)      0.350    0.163     0.566
  10          5       flat Beta(1,1)      0.500    0.234     0.766
  10          5 optimistic Beta(8,2)      0.650    0.434     0.837
 100         41  sceptical Beta(2,8)      0.391    0.302     0.483
 100         41       flat Beta(1,1)      0.412    0.319     0.508
 100         41 optimistic Beta(8,2)      0.445    0.354     0.539
1000        356  sceptical Beta(2,8)      0.354    0.325     0.384
1000        356       flat Beta(1,1)      0.356    0.327     0.386
1000        356 optimistic Beta(8,2)      0.360    0.331     0.390
sequential update over 100 patients: Beta(42, 60); batch: Beta(42, 60)
```

With no data the three priors disagree sharply, with means 0.2, 0.5 and 0.8. After 10 patients they are still far apart, because 10 observations carry about as much weight as the prior's 10 pseudo-trials. After 100 patients the posterior means differ by only a few hundredths, and after 1,000 they agree to about one percentage point, with nearly identical credible intervals around the true rate of 0.35. Updating one patient at a time gives exactly the same Beta distribution as updating with all 100 at once. The prior matters when data are scarce, which is exactly when outside knowledge is most valuable, and it fades as evidence accumulates.

::: challenge Beta update [easy]
Write `beta_update(a, b, successes, failures)` returning a tuple `(new_a, new_b, post_mean)` for a Beta(a, b) prior after the given counts, where `post_mean` is the posterior mean.
```python starter
def beta_update(a, b, successes, failures):
    return (a, b, successes / (successes + failures))
```
```python solution
def beta_update(a, b, successes, failures):
    na, nb = a + successes, b + failures
    return (na, nb, na / (na + nb))
```
```python test
assert beta_update(1, 1, 7, 3) == (8, 4, 8 / 12), "Flat prior plus 7 successes and 3 failures."
_r = beta_update(2, 8, 0, 0)
assert _r[:2] == (2, 8) and abs(_r[2] - 0.2) < 1e-12, "No data leaves the prior unchanged."
_s = beta_update(*beta_update(1, 1, 3, 2)[:2], 4, 1)
assert _s == beta_update(1, 1, 7, 3), "Sequential updating equals batch updating."
"SUCCESS: You updated a beta prior."
```
Hint: Add successes to a and failures to b; the mean of Beta(a, b) is a/(a + b).
:::

## 2. Credible intervals and decisions

A 95% **credible interval** contains the parameter with posterior probability 95%, given the prior and the data. That is the statement people often mistakenly make about confidence intervals. Do credible intervals also behave well over repeated samples? With a weakly informative prior they often do: the **Jeffreys** interval, from the Beta(½, ½) prior, has frequentist coverage close to 95%, competitive with the [Wilson interval](#/notebook-lab?lesson=math-confidence-intervals), and far better than the Wald interval for small samples.

The posterior also answers decision questions directly. In an A/B test, the probability that version B's conversion rate exceeds A's is P(p_B > p_A | data), computed by drawing many values from the two posteriors and counting how often B's draw is larger. One can also estimate the **expected loss** of choosing B: how much conversion is given up, on average, in the cases where A is actually better.

::: math
\[ P(p_B > p_A \mid \text{data}) \approx \frac{1}{M}\sum_{m=1}^M \mathbf 1\big[p_B^{(m)} > p_A^{(m)}\big], \quad p_A^{(m)} \sim \text{Beta}(a + k_A, b + n_A - k_A),\ p_B^{(m)} \sim \text{Beta}(a + k_B, b + n_B - k_B) \]
In code: compute the exact coverage of the Jeffreys and Wald 95% intervals for n = 30 over a range of true p; then for an A/B test with 1,000 visitors each and 52 vs 68 conversions, estimate P(p_B > p_A), the expected loss of choosing B, and the posterior of the lift p_B − p_A.
:::

Predict before running: with 52 versus 68 conversions out of 1,000 each, how sure should we be that B is better?

```python type
def coverage(interval_fn, n, p):
    ks = np.arange(n + 1)
    probs = stats.binom.pmf(ks, n, p)
    return sum(pr for k, pr in zip(ks, probs) if interval_fn(k, n)[0] <= p <= interval_fn(k, n)[1])
def beta_quantile(q, a, b):
    lo, hi = 0.0, 1.0
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if stats.beta.cdf(mid, a, b) < q else (lo, mid)
    return (lo + hi) / 2
def jeffreys(k, n):
    lo = 0.0 if k == 0 else beta_quantile(0.025, k + 0.5, n - k + 0.5)
    hi = 1.0 if k == n else beta_quantile(0.975, k + 0.5, n - k + 0.5)
    return (lo, hi)
def wald(k, n):
    ph = k / n
    h = 1.96 * math.sqrt(ph * (1 - ph) / n)
    return (ph - h, ph + h)
ps = np.linspace(0.02, 0.5, 49)
cj = [coverage(jeffreys, 30, p) for p in ps]
cw = [coverage(wald, 30, p) for p in ps]
# beta_quantile inverts the cdf by bisection, which stays reliable for the small shape parameters here
print(f"n=30 coverage over p in [0.02, 0.5]: Jeffreys mean {np.mean(cj):.3f}, min {min(cj):.3f}; Wald mean {np.mean(cw):.3f}, min {min(cw):.3f}")

kA, nA, kB, nB = 52, 1000, 68, 1000
draws = 200_000
pA = rng.beta(1 + kA, 1 + nA - kA, draws)
pB = rng.beta(1 + kB, 1 + nB - kB, draws)
lift = pB - pA
print(f"P(B better than A) = {np.mean(pB > pA):.3f}")
print(f"expected loss of choosing B = {np.mean(np.maximum(pA - pB, 0)):.5f}; of choosing A = {np.mean(np.maximum(pB - pA, 0)):.5f}")
print(f"lift posterior: mean {lift.mean():.4f}, 95% credible interval {np.percentile(lift, 2.5):.4f} to {np.percentile(lift, 97.5):.4f}")
print(f"P(lift > 1 percentage point) = {np.mean(lift > 0.01):.3f}")
```

```output
n=30 coverage over p in [0.02, 0.5]: Jeffreys mean 0.950, min 0.889; Wald mean 0.896, min 0.454
P(B better than A) = 0.933
expected loss of choosing B = 0.00032; of choosing A = 0.01626
lift posterior: mean 0.0159, 95% credible interval -0.0049 to 0.0369
P(lift > 1 percentage point) = 0.711
```

The Jeffreys interval's coverage for n = 30 averages close to 95% across true rates, while the Wald interval averages well under and collapses for small p. A Bayesian procedure with a mild prior can therefore have good frequentist properties too. For the A/B test, the posterior probability that B is better is about 0.93, a direct answer that a p-value does not give. The expected loss of choosing B is tiny, a few hundredths of a percentage point, compared with about one and a half points for choosing A, because when A is better it is only slightly better. The lift's 95% credible interval still includes zero, and the probability that B is better by more than a full percentage point is about 0.7: B is probably better, but by how much is still uncertain.

::: challenge Probability that B beats A [medium]
Write `prob_b_beats_a(kA, nA, kB, nB, draws, seed)` using flat Beta(1, 1) priors: draw `draws` values from each posterior with `np.random.default_rng(seed)` (first all A's draws, then all B's) and return the fraction in which B's draw exceeds A's.
```python starter
def prob_b_beats_a(kA, nA, kB, nB, draws, seed):
    return float(kB / nB > kA / nA)
```
```python solution
def prob_b_beats_a(kA, nA, kB, nB, draws, seed):
    r = np.random.default_rng(seed)
    a = r.beta(1 + kA, 1 + nA - kA, draws)
    b = r.beta(1 + kB, 1 + nB - kB, draws)
    return float(np.mean(b > a))
```
```python test
_p = prob_b_beats_a(52, 1000, 68, 1000, 100000, 1)
assert 0.88 < _p < 0.97, "Matches the demo's posterior probability."
assert abs(prob_b_beats_a(10, 100, 10, 100, 100000, 2) - 0.5) < 0.01, "Identical data give 50%."
assert prob_b_beats_a(1, 3, 2, 3, 100000, 3) < 0.85, "Tiny samples leave real doubt."
"SUCCESS: You computed a posterior probability of superiority."
```
Hint: Draw from Beta(1 + k, 1 + n − k) for each version and average the comparison `b > a`.
:::

## 3. Shrinkage: borrowing strength across groups

Suppose 40 hospitals each perform a different number of operations and we want each hospital's true complication rate. Small hospitals' raw rates are wildly variable: one with 12 operations and no complications looks perfect, one with 2 complications looks dangerous. If the hospitals' true rates come from a common distribution, a **hierarchical** model estimates that distribution from all hospitals together and uses it as the prior for each one. Each hospital's estimate is pulled, or **shrunk**, towards the overall mean, strongly for small hospitals with little data and hardly at all for large ones.

The approach below is **empirical Bayes**: fit a Beta(a, b) to the spread of the raw rates by the method of moments (subtracting the part of the spread due to binomial noise), then update each hospital's Beta(a, b) with its own counts. Shrinkage estimates have lower total error than the raw rates, a result related to Stein's paradox.

::: math
\[ \hat p_j^{\text{EB}} = \frac{a + k_j}{a + b + n_j} = w_j\,\frac{k_j}{n_j} + (1 - w_j)\,\frac{a}{a + b}, \qquad w_j = \frac{n_j}{a + b + n_j} \]
In code: simulate 40 hospitals with true rates from Beta(8, 92) (mean 8%) and caseloads from 10 to 400; estimate a and b from the raw rates by moments, compute the shrunk estimates, and compare the root mean squared error of raw and shrunk estimates against the true rates, for small and large hospitals.
:::

Predict before running: which hospitals' estimates will improve most from shrinkage?

```python type
J = 40
true_p = rng.beta(8, 92, J)
n_ops = rng.integers(10, 401, J)
k_comp = rng.binomial(n_ops, true_p)
raw = k_comp / n_ops
m = np.average(raw, weights=n_ops)
var_raw = np.var(raw)
noise = np.mean(m * (1 - m) / n_ops)
var_true = max(var_raw - noise, 1e-6)
strength = m * (1 - m) / var_true - 1
a_hat, b_hat = m * strength, (1 - m) * strength
shrunk = (a_hat + k_comp) / (a_hat + b_hat + n_ops)
print(f"fitted prior Beta({a_hat:.1f}, {b_hat:.1f}): mean {m:.3f}, worth {a_hat + b_hat:.0f} pseudo-operations (true Beta(8, 92))")
small, large = n_ops < 100, n_ops >= 100
for label, mask in (("all", np.ones(J, bool)), ("small (<100 ops)", small), ("large (>=100)", large)):
    rr = math.sqrt(np.mean((raw[mask] - true_p[mask]) ** 2))
    rs = math.sqrt(np.mean((shrunk[mask] - true_p[mask]) ** 2))
    print(f"{label:17s}: RMSE raw {rr:.4f}, shrunk {rs:.4f} ({mask.sum()} hospitals)")
order = np.argsort(n_ops)
plt.scatter(n_ops, raw, label="raw rate", alpha=0.6)
plt.scatter(n_ops, shrunk, label="shrunk estimate", marker="x")
plt.axhline(m, color="k", linewidth=0.8)
plt.xlabel("operations")
plt.ylabel("complication rate")
plt.legend()
plt.show()
```

```output
fitted prior Beta(13.8, 149.8): mean 0.085, worth 164 pseudo-operations (true Beta(8, 92))
all              : RMSE raw 0.0199, shrunk 0.0154 (40 hospitals)
small (<100 ops) : RMSE raw 0.0261, shrunk 0.0165 (11 hospitals)
large (>=100)    : RMSE raw 0.0169, shrunk 0.0149 (29 hospitals)
```

The fitted prior is close in mean to the true Beta(8, 92), though its strength, the number of pseudo-operations it is worth, is estimated with considerable error from only 40 hospitals. Shrinkage reduces the overall error of the estimates by about a quarter, and the biggest gain is in the small hospitals, whose error falls by more than a third because their raw rates are dominated by noise; the large hospitals gain much less, because their own data outweigh the prior and their estimates move only a little. In the plot the crosses for small hospitals are pulled towards the overall mean, while for large hospitals raw and shrunk estimates almost coincide. Ranking hospitals by raw rates would put small hospitals at both the top and the bottom by chance; ranking by shrunk estimates largely avoids that.

## 4. Posterior predictive distributions

Often the real question is not about the parameter but about future data: how many of the next 20 customers will buy, or how many defects will the next batch contain? The **posterior predictive distribution** averages the sampling distribution over the posterior. For the beta–binomial model it has a closed form, the **beta-binomial distribution**, and it is wider than the binomial distribution obtained by plugging in a single estimate of p, because it includes uncertainty about p as well as the randomness of future trials.

The difference matters most with little data. After 4 successes in 10 trials, a plug-in Binomial(20, 0.4) prediction for the next 20 trials is too confident, and its prediction intervals miss too often.

::: math
\[ P(\tilde k \mid k) = \int_0^1 \binom{m}{\tilde k} p^{\tilde k}(1 - p)^{m - \tilde k}\,\text{Beta}(p;\, a + k,\, b + n - k)\,dp = \text{BetaBinom}(\tilde k;\ m,\ a + k,\ b + n - k) \]
In code: after 4 of 10 with a flat prior, compare the plug-in Binomial(20, 0.4) and the predictive BetaBinom(20, 5, 7): their standard deviations and central 90% intervals; then over 20,000 simulated studies with true p drawn from the prior, measure how often each 90% interval contains the actual count in the next 20 trials.
:::

Predict before running: will the plug-in interval achieve its nominal 90% coverage?

```python type
plug = stats.binom(20, 0.4)
pred = stats.betabinom(20, 5, 7)
print(f"plug-in Binomial(20, 0.4): sd {plug.std():.2f}, 90% interval {plug.ppf(0.05):.0f} to {plug.ppf(0.95):.0f}")
print(f"predictive BetaBinom(20, 5, 7): sd {pred.std():.2f}, 90% interval {pred.ppf(0.05):.0f} to {pred.ppf(0.95):.0f}")
sims = 20000
p_true = rng.random(sims)
k10 = rng.binomial(10, p_true)
k20 = rng.binomial(20, p_true)
lo_pl = stats.binom.ppf(0.05, 20, k10 / 10)
hi_pl = stats.binom.ppf(0.95, 20, k10 / 10)
lo_pr = stats.betabinom.ppf(0.05, 20, 1 + k10, 1 + 10 - k10)
hi_pr = stats.betabinom.ppf(0.95, 20, 1 + k10, 1 + 10 - k10)
print(f"coverage of nominal 90% intervals for the next 20: plug-in {np.mean((k20 >= lo_pl) & (k20 <= hi_pl)):.3f}, posterior predictive {np.mean((k20 >= lo_pr) & (k20 <= hi_pr)):.3f}")
```

```output
plug-in Binomial(20, 0.4): sd 2.19, 90% interval 4 to 12
predictive BetaBinom(20, 5, 7): sd 3.46, 90% interval 3 to 14
coverage of nominal 90% intervals for the next 20: plug-in 0.677, posterior predictive 0.942
```

The predictive distribution has a noticeably larger standard deviation than the plug-in binomial, and a wider 90% interval. Over many simulated studies the plug-in interval covers the next 20 trials' count well under 90% of the time, partly because when the first 10 trials happen to be all successes or all failures it predicts the future with near-certainty. The posterior predictive interval achieves at least its nominal coverage (slightly more, because counts are discrete and the interval endpoints are included). Using an estimate as if it were the true value systematically understates future uncertainty.

## 5. Markov chain Monte Carlo

Conjugate priors exist only for simple models. For most realistic models the posterior's normalising constant is an intractable integral, but **Markov chain Monte Carlo** (MCMC) can draw samples from the posterior knowing it only up to that constant. The **Metropolis algorithm** proposes a random step from the current value and accepts it with probability min(1, posterior ratio); otherwise it stays put. The sequence of values is a Markov chain whose long-run distribution is the posterior. The step size matters: tiny steps are almost always accepted but explore slowly; huge steps are almost always rejected. Effective sample size measures how many independent draws the correlated chain is worth.

The demo fits a logistic dose–response curve, P(response) = 1/(1 + e^(−(α + β·dose))), with normal priors, a two-parameter model with no conjugate prior, and checks the MCMC result against a brute-force grid.

::: math
\[ \text{accept } \theta' \text{ with probability } \min\!\Big(1, \frac{p(\theta')\,L(\theta')}{p(\theta)\,L(\theta)}\Big), \qquad \theta' = \theta + \varepsilon,\ \varepsilon \sim N(0, s^2 I) \]
In code: dose–response data at 5 doses with 20 animals each; run Metropolis on (α, β) with step sizes 0.02, 0.4 and 5 for 20,000 iterations; report acceptance rates, posterior means of β and of the dose giving 50% response (−α/β), and a crude effective sample size; compare with a 400 × 400 grid.
:::

Predict before running: which step size will give the most useful samples?

```python type
doses = np.array([0.0, 1.0, 2.0, 3.0, 4.0])
animals = np.full(5, 20)
responders = np.array([1, 4, 9, 15, 19])
def log_post(al, be):
    eta = al + be * doses
    loglik = np.sum(responders * eta - animals * np.logaddexp(0, eta))
    return loglik - al ** 2 / (2 * 10 ** 2) - be ** 2 / (2 * 10 ** 2)
def ess(chain):
    c = chain - chain.mean()
    acf = np.correlate(c, c, "full")[len(c) - 1:] / (c @ c)
    cut = np.argmax(acf < 0.05) if np.any(acf < 0.05) else len(acf)
    return len(chain) / (1 + 2 * acf[1:cut].sum())
for step in (0.02, 0.4, 5.0):
    theta = np.array([0.0, 0.0])
    lp = log_post(*theta)
    chain, acc = [], 0
    for it in range(20000):
        prop = theta + rng.normal(0, step, 2)
        lp_prop = log_post(*prop)
        if math.log(rng.random()) < lp_prop - lp:
            theta, lp = prop, lp_prop
            acc += 1
        chain.append(theta.copy())
    ch = np.array(chain[2000:])
    print(f"step {step:4}: acceptance {acc / 20000:.2f}, mean beta {ch[:, 1].mean():.3f}, mean ED50 {np.mean(-ch[:, 0] / ch[:, 1]):.3f}, ESS of beta {ess(ch[:, 1]):7.0f} of {len(ch)}")
A_g, B_g = np.meshgrid(np.linspace(-6, 1, 400), np.linspace(0.01, 4, 400), indexing="ij")
LP = np.vectorize(log_post)(A_g, B_g)
W = np.exp(LP - LP.max())
W /= W.sum()
print(f"grid: mean beta {np.sum(W * B_g):.3f}, mean ED50 {np.sum(W * (-A_g / B_g)):.3f}")
```

```output
step 0.02: acceptance 0.94, mean beta 1.494, mean ED50 2.137, ESS of beta       4 of 18000
step  0.4: acceptance 0.29, mean beta 1.404, mean ED50 2.099, ESS of beta     554 of 18000
step  5.0: acceptance 0.01, mean beta 1.464, mean ED50 2.107, ESS of beta      66 of 18000
grid: mean beta 1.427, mean ED50 2.105
```

With step size 0.02 almost every proposal is accepted, but the chain creeps, its draws are highly correlated, and its effective sample size is a small fraction of the 18,000 draws kept; its estimates may be off because it has not explored the posterior. With step size 5 nearly every proposal lands far out in the tails and is rejected, so the chain sits still for long stretches, again with low effective sample size. The middle step size, with an acceptance rate in the range usually recommended for random-walk Metropolis, explores efficiently and agrees closely with the grid's posterior mean of β and of the 50% response dose. With two parameters a grid is feasible; with twenty it would need 400²⁰ points, while MCMC scales to such models, which is why modern Bayesian software (Stan, PyMC) is built on refined MCMC methods.

## Reference: Bayesian statistics

- Posterior ∝ prior × likelihood. Beta(a, b) prior + k of n ⇒ Beta(a + k, b + n − k); priors act as pseudo-counts and fade as data grow.
- Credible interval: posterior probability 95%. Jeffreys Beta(½, ½) intervals have good frequentist coverage.
- Decisions: P(p_B > p_A) and expected loss by sampling the posteriors.
- Hierarchical / empirical Bayes: shrink noisy group estimates towards a fitted common prior; weight n/(a + b + n).
- Posterior predictive (beta-binomial) is wider than the plug-in prediction and covers properly.
- MCMC (Metropolis): accept with min(1, ratio); tune the step size; check effective sample size and compare with a known answer when possible.

As a transfer task, model the number of support tickets per day as Poisson with rate λ and a Gamma(α, β) prior, for which the posterior after counts x₁, …, xₙ is Gamma(α + Σx, β + n). Choose a prior from last year's average, update it with 14 days of simulated counts, give a 90% credible interval for λ, compute the posterior predictive distribution of tomorrow's count (a negative binomial) by simulation, and check by Metropolis sampling that you get the same posterior. The next lesson finds the parameter values that make the data most probable, without a prior: maximum likelihood.
