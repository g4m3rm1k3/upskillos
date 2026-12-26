# Maximum likelihood

Where do estimators come from? For a mean, the sample mean is obvious; for a regression, least squares is a natural choice. But how should one estimate the shape of a Weibull distribution of bearing lifetimes, the rate of failures when some units are still running when the study ends, or the parameters of a logistic model? **Maximum likelihood** is the general recipe that answers all of these: choose the parameter values under which the observed data would have been most probable.

The **likelihood** L(θ) is the probability (or density) of the observed data, viewed as a function of the parameter θ with the data held fixed. It is not a probability distribution for θ: it need not integrate to one, and no prior is involved, unlike the [Bayesian posterior](#/notebook-lab?lesson=math-bayesian-statistics). The **maximum likelihood estimate** (MLE) is the θ that maximises L, or equivalently the log-likelihood ℓ(θ) = log L(θ), which turns products of densities into sums.

This lesson derives MLEs in closed form and finds them numerically, obtains standard errors from the curvature of the log-likelihood, handles **censored** data, which least squares cannot, and builds **likelihood ratio** tests and intervals. Prerequisites: [Bayesian statistics](#/notebook-lab?lesson=math-bayesian-statistics), [discrete distributions](#/notebook-lab?lesson=math-discrete-distributions) and [confidence intervals](#/notebook-lab?lesson=math-confidence-intervals). Run the demos in order: the first one imports the libraries the rest use.

## 1. The likelihood function

For independent observations x₁, …, xₙ from a density f(x; θ), the likelihood is the product of the densities, and the log-likelihood is the sum of their logarithms. Products of many small numbers underflow to zero on a computer; sums of logs do not, which is one practical reason for working on the log scale.

For a Poisson rate λ with counts x₁, …, xₙ, the log-likelihood is ℓ(λ) = Σxᵢ log λ − nλ − Σ log xᵢ!. Setting the derivative Σxᵢ/λ − n to zero gives λ̂ = x̄: the MLE is the sample mean. The demo checks this against a grid, and shows that the raw likelihood of a larger data set underflows.

::: math
\[ \ell(\lambda) = \sum_i \big(x_i \log\lambda - \lambda - \log x_i!\big), \qquad \ell'(\lambda) = \frac{\sum_i x_i}{\lambda} - n = 0 \implies \hat\lambda = \bar x \]
In code: daily counts of website errors for 30 days; evaluate the log-likelihood on a grid of λ, find its maximum, compare with the sample mean; then compute the raw likelihood product for 2,000 days.
:::

Predict before running: what will the product of 2,000 Poisson probabilities evaluate to on a computer?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats, optimize

rng = np.random.default_rng(196)
counts = rng.poisson(4.2, 30)
lam_grid = np.linspace(2, 7, 2001)
loglik = np.array([stats.poisson.logpmf(counts, lam).sum() for lam in lam_grid])
print(f"sample mean {counts.mean():.4f}; grid maximiser {lam_grid[np.argmax(loglik)]:.4f}; max log-likelihood {loglik.max():.3f}")
big = rng.poisson(4.2, 2000)
print(f"raw likelihood of 2000 days: {np.prod(stats.poisson.pmf(big, 4.2))}; log-likelihood: {stats.poisson.logpmf(big, 4.2).sum():.1f}")
plt.plot(lam_grid, loglik)
plt.axvline(counts.mean(), color="k", linestyle="--")
plt.xlabel("rate lambda")
plt.ylabel("log-likelihood")
plt.show()
```

```output
sample mean 3.7000; grid maximiser 3.7000; max log-likelihood -67.646
raw likelihood of 2000 days: 0.0; log-likelihood: -4245.6
```

The grid's maximum sits at the sample mean, as the calculus predicted. The log-likelihood curve is a smooth hill whose peak is the estimate; how sharply it curves around the peak will turn out to measure the estimate's precision. The raw likelihood of 2,000 observations is a product of 2,000 numbers below 0.2, far smaller than the smallest positive floating-point number (about 10⁻³⁰⁸), so it evaluates to exactly 0.0, while the log-likelihood is an ordinary number in the thousands. Always maximise the log-likelihood.

## 2. Numerical maximisation

Most likelihoods have no closed-form maximum. The **Weibull distribution**, widely used for lifetimes, has density f(x) = (k/λ)(x/λ)^(k−1) e^(−(x/λ)^k), with shape k and scale λ; its shape describes whether failures become more likely with age (k > 1) or less (k < 1). Setting the derivatives to zero gives equations that must be solved numerically. The standard approach is to pass the negative log-likelihood to an optimiser. Optimising over log k and log λ keeps both parameters positive without constraints.

::: math
\[ \ell(k, \lambda) = n\log k - nk\log\lambda + (k - 1)\sum_i \log x_i - \sum_i (x_i/\lambda)^k, \qquad (\hat k, \hat\lambda) = \arg\max \ell \]
In code: 40 bearing lifetimes from a Weibull with k = 2.5, λ = 1,000 hours; minimise the negative log-likelihood over (log k, log λ) with scipy.optimize.minimize; compare with scipy.stats.weibull_min.fit and with the true values.
:::

Predict before running: will the estimated shape be close to the true 2.5 with only 40 lifetimes?

```python type
life = stats.weibull_min.rvs(2.5, scale=1000, size=40, random_state=rng)
def nll_weibull(params, x):
    k, lam = np.exp(params)
    return -np.sum(np.log(k / lam) + (k - 1) * np.log(x / lam) - (x / lam) ** k)
res = optimize.minimize(nll_weibull, x0=[0.0, math.log(life.mean())], args=(life,), method="Nelder-Mead", options={"xatol": 1e-8, "fatol": 1e-10, "maxiter": 5000})
k_hat, lam_hat = np.exp(res.x)
c, loc, scale = stats.weibull_min.fit(life, floc=0)
print(f"our optimiser: shape {k_hat:.4f}, scale {lam_hat:.2f}, negative log-likelihood {res.fun:.4f}, iterations {res.nit}")
print(f"scipy fit:     shape {c:.4f}, scale {scale:.2f}")
print(f"true values:   shape 2.5, scale 1000")
```

```output
our optimiser: shape 2.3894, scale 886.53, negative log-likelihood 289.8726, iterations 82
scipy fit:     shape 2.3894, scale 886.53
true values:   shape 2.5, scale 1000
```

Our optimiser and scipy's fitting routine agree to several decimal places, as they should, since they maximise the same function. The shape estimate, 2.39, is near the true 2.5, while the scale estimate is about 11% below the true 1,000 hours: with only 40 lifetimes, sampling error of this size is expected, as the next section quantifies. The optimiser took a few dozen to a hundred iterations of the Nelder–Mead simplex method, which needs no derivatives. Starting values matter for harder problems: here the scale starts at the sample mean and the shape at 1.

## 3. Standard errors from curvature

A sharply peaked log-likelihood pins the parameter down; a flat one does not. The curvature at the peak, minus the second derivative of ℓ, is the **observed information**. For large samples the MLE is approximately normal with variance equal to the inverse of the information, so the standard error is 1/√(−ℓ''(θ̂)); with several parameters, the inverse of the matrix of second derivatives (the Hessian) gives the variances and covariances. For the Poisson model, −ℓ''(λ̂) = n/λ̂, so SE = √(λ̂/n), the familiar formula.

The demo computes the Hessian of the Weibull negative log-likelihood numerically by finite differences and checks the resulting standard errors against the spread of MLEs over 1,000 simulated data sets.

::: math
\[ \widehat{\operatorname{Var}}(\hat\theta) = \big[-\nabla^2\ell(\hat\theta)\big]^{-1}, \qquad \frac{\partial^2 f}{\partial\theta_i\,\partial\theta_j} \approx \frac{f(\theta + h e_i + h e_j) - f(\theta + h e_i - h e_j) - f(\theta - h e_i + h e_j) + f(\theta - h e_i - h e_j)}{4h^2} \]
In code: numerical Hessian of the negative log-likelihood in (k, λ) at the MLE; invert for SEs; refit 1,000 simulated data sets of 40 from the fitted Weibull and compare the SD of the shape and scale estimates.
:::

Predict before running: will the curvature-based SE of the shape agree with the simulated spread of shape estimates?

```python type
def nll_kl(theta, x):
    k, lam = theta
    return -np.sum(np.log(k / lam) + (k - 1) * np.log(x / lam) - (x / lam) ** k)
def hessian(f, theta, h):
    theta = np.asarray(theta, float)
    d = len(theta)
    H = np.zeros((d, d))
    for i in range(d):
        for j in range(d):
            ei, ej = np.eye(d)[i] * h[i], np.eye(d)[j] * h[j]
            H[i, j] = (f(theta + ei + ej) - f(theta + ei - ej) - f(theta - ei + ej) + f(theta - ei - ej)) / (4 * h[i] * h[j])
    return H
H = hessian(lambda t: nll_kl(t, life), [k_hat, lam_hat], h=[1e-3 * k_hat, 1e-3 * lam_hat])
cov = np.linalg.inv(H)
se_k, se_lam = np.sqrt(np.diag(cov))
print(f"curvature SEs: shape {se_k:.3f}, scale {se_lam:.1f}; correlation {cov[0, 1] / (se_k * se_lam):+.3f}")
sim_k, sim_l = [], []
for _ in range(1000):
    xs = stats.weibull_min.rvs(k_hat, scale=lam_hat, size=40, random_state=rng)
    r = optimize.minimize(nll_weibull, x0=[math.log(k_hat), math.log(lam_hat)], args=(xs,), method="Nelder-Mead")
    kk, ll = np.exp(r.x)
    sim_k.append(kk)
    sim_l.append(ll)
print(f"simulated SDs: shape {np.std(sim_k):.3f}, scale {np.std(sim_l):.1f}; mean shape estimate {np.mean(sim_k):.3f} vs true {k_hat:.3f}")
print(f"95% Wald interval for shape: {k_hat - 1.96 * se_k:.2f} to {k_hat + 1.96 * se_k:.2f}")
```

```output
curvature SEs: shape 0.296, scale 61.9; correlation +0.321
simulated SDs: shape 0.309, scale 61.4; mean shape estimate 2.475 vs true 2.389
95% Wald interval for shape: 1.81 to 2.97
```

The standard errors from the curvature of one log-likelihood closely match the spread of estimates across 1,000 simulated data sets, for both the shape and the scale. The shape and scale estimates are moderately correlated, about +0.3, so an error in one tends to come with an error in the same direction in the other. The simulation also reveals that the MLE of the shape is slightly biased upwards for n = 40, averaging a few percent above the value used to simulate: MLEs are not always unbiased, though the bias shrinks like 1/n, faster than the standard error, which shrinks like 1/√n. The 95% interval for the shape is wide, but it lies above 1, so the data show that failures become more likely as bearings age.

::: challenge Poisson MLE and its standard error [easy]
Write `poisson_mle(counts)` returning a tuple `(lam_hat, se)`, where `lam_hat` is the MLE of the Poisson rate and `se` is 1/√(observed information), with information n/λ̂.
```python starter
def poisson_mle(counts):
    x = np.asarray(counts, float)
    return (float(np.median(x)), float(x.std(ddof=1)))
```
```python solution
def poisson_mle(counts):
    x = np.asarray(counts, float)
    lam = x.mean()
    return (float(lam), float(math.sqrt(lam / len(x))))
```
```python test
_l, _s = poisson_mle([2, 4, 3, 7, 4])
assert abs(_l - 4.0) < 1e-12 and abs(_s - math.sqrt(4 / 5)) < 1e-12, "Mean and sqrt(lambda/n)."
_l2, _s2 = poisson_mle(counts)
assert abs(_l2 - counts.mean()) < 1e-12, "Matches the demo's grid maximum."
_h = hessian(lambda t: -stats.poisson.logpmf(counts, t[0]).sum(), [_l2], h=[1e-3])
assert abs(1 / math.sqrt(_h[0, 0]) - _s2) < 1e-4, "Agrees with the numerical curvature."
"SUCCESS: You derived a Poisson MLE and its standard error."
```
Hint: The MLE is the sample mean; the standard error is √(λ̂/n).
:::

## 4. Censored data

In reliability and medical studies, the study often ends before every unit has failed. A bearing still running at the end of a 1,500-hour test has a lifetime of *more than* 1,500 hours: a **right-censored** observation. Dropping censored units throws away the longest-lived ones and biases lifetimes downwards; treating the censoring time as a failure time does the same. The likelihood handles censoring naturally. A failure at time t contributes its density f(t); a unit censored at time c contributes the probability of surviving past c, the survival function S(c) = P(T > c).

For exponential lifetimes with rate λ, this gives a strikingly simple MLE: λ̂ = (number of failures) / (total time on test, summed over all units, failed or not). The demo compares this with the naive approaches.

::: math
\[ \ell(\lambda) = \sum_{\text{failures}} \log f(t_i) + \sum_{\text{censored}} \log S(c_j) = d\log\lambda - \lambda\sum_{\text{all}} t_i, \qquad \hat\lambda = \frac{d}{\sum_{\text{all}} t_i} \]
In code: 200 components with exponential lifetimes of mean 2,000 hours, a test stopped at 1,500 hours; estimate the mean lifetime 1/λ by (a) averaging only observed failures, (b) treating censoring times as failures, and (c) the censored MLE; repeat 2,000 times to compare the average estimates.
:::

Predict before running: which estimate of the 2,000-hour mean lifetime will be closest to the truth?

```python type
def censored_estimates(n=200, mean_life=2000.0, stop=1500.0):
    t = rng.exponential(mean_life, n)
    failed = t <= stop
    obs = np.minimum(t, stop)
    drop = obs[failed].mean()
    as_fail = obs.mean()
    mle = obs.sum() / failed.sum()
    return drop, as_fail, mle, failed.mean()
one = censored_estimates()
print(f"one study: {one[3]:.0%} failed; mean of failures only {one[0]:.0f}, censoring as failure {one[1]:.0f}, censored MLE {one[2]:.0f}")
reps = np.array([censored_estimates() for _ in range(2000)])
for name, col in (("failures only", 0), ("censoring as failure", 1), ("censored MLE", 2)):
    print(f"{name:21s}: average estimate {reps[:, col].mean():7.0f} h (true 2000), sd {reps[:, col].std():5.0f}")
```

```output
one study: 54% failed; mean of failures only 651, censoring as failure 1046, censored MLE 1955
failures only        : average estimate     658 h (true 2000), sd    41
censoring as failure : average estimate    1055 h (true 2000), sd    37
censored MLE         : average estimate    2008 h (true 2000), sd   200
```

Only about half of the components fail during the 1,500-hour test. Averaging the failures alone estimates the mean lifetime at well under 1,000 hours, less than half the truth, because every failure observed is by construction shorter than 1,500 hours. Treating the survivors as if they failed at 1,500 hours is better but still far too low. The censored MLE, failures divided by total time on test, averages close to the true 2,000 hours. The information in a survivor, "it lasted at least this long", is real information, and the likelihood uses exactly that much of it.

::: challenge Exponential MLE with censoring [medium]
Write `exp_censored_mle(times, failed)` returning the MLE of the mean lifetime 1/λ for exponential data, where `times` are the observed times (failure or censoring) and `failed` is a boolean array that is True for failures. Raise `ValueError` if there are no failures.
```python starter
def exp_censored_mle(times, failed):
    t = np.asarray(times, float)
    f = np.asarray(failed, bool)
    return float(t[f].mean())
```
```python solution
def exp_censored_mle(times, failed):
    t = np.asarray(times, float)
    f = np.asarray(failed, bool)
    if f.sum() == 0:
        raise ValueError("no failures: the MLE does not exist")
    return float(t.sum() / f.sum())
```
```python test
assert abs(exp_censored_mle([100, 200, 300, 300], [True, True, False, False]) - 450) < 1e-12, "900 hours on test, 2 failures."
assert abs(exp_censored_mle([5.0, 7.0], [True, True]) - 6.0) < 1e-12, "Without censoring it is the sample mean."
try:
    exp_censored_mle([10, 10], [False, False])
    raise AssertionError("should raise")
except ValueError:
    pass
"SUCCESS: You estimated a lifetime from censored data."
```
Hint: The mean lifetime is the total of all times divided by the number of failures.
:::

## 5. Likelihood ratio tests and intervals

To test a hypothesis that fixes a parameter, θ = θ₀, compare the maximised log-likelihood with the log-likelihood at θ₀. **Wilks' theorem** says that, for large samples when the hypothesis is true, twice the difference, the **likelihood ratio statistic**, has approximately a chi-square distribution with degrees of freedom equal to the number of parameters fixed. Inverting the test gives a **likelihood interval**: all θ₀ that the test would not reject, the θ values where ℓ is within 1.92 (half of 3.84, the 95% point of χ²₁) of its maximum.

Unlike the Wald interval θ̂ ± 1.96 SE, the likelihood interval follows the shape of the log-likelihood, so it is asymmetric when the likelihood is, and it never includes impossible values. For a Poisson rate with small counts, the difference in coverage is substantial.

::: math
\[ \Lambda = 2\big[\ell(\hat\theta) - \ell(\theta_0)\big] \;\dot\sim\; \chi^2_1 \text{ under } H_0, \qquad \text{95\% likelihood interval} = \{\theta : \ell(\theta) \ge \ell(\hat\theta) - 1.92\} \]
In code: for Poisson counts over n = 5 days with true rate 1.5, compute Wald and likelihood intervals (by root finding on each side of λ̂), and their coverage over 20,000 simulated data sets; test H₀: λ = 4.2 for the 30-day error counts.
:::

Predict before running: which interval's coverage will be closer to 95% for so few small counts?

```python type
def lr_interval(total, n, crit=3.841):
    lam_hat = total / n
    def drop(lam):
        ll_hat = total * math.log(lam_hat) - n * lam_hat if total > 0 else 0.0
        return 2 * (ll_hat - (total * math.log(lam) - n * lam)) - crit
    lo = optimize.brentq(drop, 1e-12, lam_hat) if total > 0 else 0.0
    hi = optimize.brentq(drop, max(lam_hat, 1e-9), lam_hat + 50 / n + 10)
    return lo, hi
n_days, true_lam = 5, 1.5
cov_w, cov_lr = 0, 0
for total in rng.poisson(true_lam * n_days, 20000):
    lam_hat = total / n_days
    se = math.sqrt(lam_hat / n_days)
    cov_w += lam_hat - 1.96 * se <= true_lam <= lam_hat + 1.96 * se
    lo, hi = lr_interval(total, n_days)
    cov_lr += lo <= true_lam <= hi
print(f"coverage with n=5, lambda=1.5: Wald {cov_w / 20000:.3f}, likelihood ratio {cov_lr / 20000:.3f}")
print("example total 3 in 5 days: Wald", tuple(round(v, 3) for v in (0.6 - 1.96 * math.sqrt(0.6 / 5), 0.6 + 1.96 * math.sqrt(0.6 / 5))), " LR", tuple(round(v, 3) for v in lr_interval(3, 5)))
lam0 = 4.2
lr_stat = 2 * (stats.poisson.logpmf(counts, counts.mean()).sum() - stats.poisson.logpmf(counts, lam0).sum())
print(f"test of lambda = {lam0} on the 30-day counts: LR statistic {lr_stat:.3f}, p-value {stats.chi2.sf(lr_stat, 1):.3f}")
```

```output
coverage with n=5, lambda=1.5: Wald 0.934, likelihood ratio 0.958
example total 3 in 5 days: Wald (-0.079, 1.279)  LR (0.149, 1.556)
test of lambda = 4.2 on the 30-day counts: LR statistic 1.861, p-value 0.172
```

With only five days of small counts, the Wald interval undercovers, at about 93%, while the likelihood ratio interval covers slightly more than 95%, erring on the safe side. For 3 events in 5 days the Wald interval is symmetric around 0.6 and extends below zero, an impossible rate, whereas the likelihood interval is asymmetric, extending further to the right, which matches the skew of the Poisson likelihood. The test that the 30-day counts come from a rate of 4.2, the true rate used to simulate them, gives a large p-value, as it should most of the time. The same machinery, comparing maximised log-likelihoods of nested models, underlies the deviance tests of logistic and Poisson regression.

## Reference: maximum likelihood

- Likelihood L(θ) = Π f(xᵢ; θ) as a function of θ; maximise the log-likelihood (products underflow).
- Closed forms: Poisson λ̂ = x̄; exponential with censoring λ̂ = failures / total time on test.
- Numerical: minimise −ℓ with scipy.optimize.minimize, on a log scale for positive parameters.
- Standard errors: inverse of the observed information (Hessian of −ℓ at the MLE); numerical Hessian by finite differences.
- MLEs can be biased in small samples (bias ~ 1/n); they are asymptotically normal and efficient.
- Censored observations contribute S(c) = P(T > c).
- Likelihood ratio: 2[ℓ(θ̂) − ℓ(θ₀)] ~ χ²; 95% interval where ℓ is within 1.92 of its maximum.

As a transfer task, fit a Weibull model to censored bearing lifetimes: simulate 100 lifetimes with shape 1.8 and scale 1,200 hours, stop the test at 1,000 hours, write the censored log-likelihood (log density for failures, −(c/λ)^k for survivors), maximise it, and compute standard errors from the numerical Hessian. Test the hypothesis that the shape is 1 (exponential lifetimes, constant hazard) with a likelihood ratio test. The next lesson moves to functions of two variables, which this lesson's log-likelihoods already were: surfaces and contour plots.
