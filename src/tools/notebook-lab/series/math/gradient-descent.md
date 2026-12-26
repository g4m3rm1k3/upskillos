# Gradient descent in depth

Gradient descent is the simplest optimisation method: x_{k+1} = x_k − η ∇f(x_k), a step of size η straight downhill. [Walking downhill](#/notebook-lab?lesson=math-walking-downhill) introduced it, and the [Hessians lesson](#/notebook-lab?lesson=math-hessians) showed that its speed on a quadratic bowl is set by the condition number. It is also the method that trains almost every neural network, usually in its stochastic form, so it is worth understanding much more precisely: when is it guaranteed to work, how fast, what does randomness do to it, and what does it converge *to* when many answers fit equally well?

This lesson proves and checks the basic guarantee, the **descent lemma** for functions whose gradient changes at a bounded rate; measures the different convergence rates on strongly convex, merely convex and non-convex problems; sweeps the step size to find the edge of stability; replaces the full gradient with noisy **mini-batch** estimates to get **stochastic gradient descent** (SGD); watches gradient descent escape a saddle point; and shows that, started from zero on a problem with infinitely many solutions, gradient descent quietly picks the one of smallest norm.

Prerequisites: [unconstrained optimisation](#/notebook-lab?lesson=math-unconstrained-optimisation), [Hessians and curvature](#/notebook-lab?lesson=math-hessians) and [walking downhill](#/notebook-lab?lesson=math-walking-downhill). Run the demos in order: the first one imports the libraries the rest use.

## 1. The descent lemma

A function is **L-smooth** if its gradient cannot change faster than L times the distance moved: |∇f(x) − ∇f(y)| ≤ L|x − y|. For twice-differentiable functions this means the Hessian's eigenvalues are at most L in size. Then f lies below a parabola touching it at any point, and taking the step η = 1/L gives a guaranteed decrease: f(x − ∇f/L) ≤ f(x) − |∇f(x)|² / (2L). Each step reduces f by an amount proportional to the squared gradient, so the gradient must shrink, and the method cannot stall at a point where the gradient is not zero.

For the logistic-regression loss with data matrix X, L = λ_max(XᵀX) / (4n), since the sigmoid's derivative is at most ¼. The demo checks the guaranteed decrease at every step.

::: math
\[ f(y) \le f(x) + \nabla f(x)\cdot(y - x) + \frac L2|y - x|^2 \implies f\Big(x - \frac1L\nabla f(x)\Big) \le f(x) - \frac{1}{2L}|\nabla f(x)|^2 \]
In code: logistic regression on 300 simulated points with 5 features; compute L from the largest eigenvalue of XᵀX/(4n); run 200 steps of gradient descent with η = 1/L; at every step compare the actual decrease with the guaranteed |∇f|²/(2L).
:::

Predict before running: will the actual decrease ever be smaller than the guaranteed one?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

rng = np.random.default_rng(204)
n_obs, d = 300, 5
X = rng.normal(0, 1, (n_obs, d)) * np.array([1.0, 2.0, 0.5, 1.5, 3.0])
w_true = np.array([1.0, -0.5, 2.0, 0.3, -0.2])
yv = (rng.random(n_obs) < 1 / (1 + np.exp(-X @ w_true))).astype(float)
def loss(w):
    z = X @ w
    return np.mean(np.logaddexp(0, z) - yv * z)
def grad(w):
    return X.T @ (1 / (1 + np.exp(-X @ w)) - yv) / n_obs
L = np.linalg.eigvalsh(X.T @ X / (4 * n_obs))[-1]
w = np.zeros(d)
ratios, losses = [], [loss(w)]
for k in range(200):
    g = grad(w)
    guaranteed = g @ g / (2 * L)
    w_new = w - g / L
    actual = loss(w) - loss(w_new)
    ratios.append(actual / guaranteed)
    w = w_new
    losses.append(loss(w))
print(f"L = {L:.4f}; step 1/L = {1 / L:.4f}")
print(f"actual / guaranteed decrease over 200 steps: min {min(ratios):.3f}, median {np.median(ratios):.3f}, max {max(ratios):.3f}")
print(f"loss: start {losses[0]:.5f}, after 200 steps {losses[-1]:.5f}; final gradient norm {np.linalg.norm(grad(w)):.2e}")
```

```output
L = 2.4432; step 1/L = 0.4093
actual / guaranteed decrease over 200 steps: min 1.334, median 1.987, max 1.988
loss: start 0.69315, after 200 steps 0.47198; final gradient norm 3.84e-03
```

At every one of the 200 steps the actual decrease is at least the guaranteed amount; the ratio never drops below 1, and it is typically between 1 and 2, because L is a worst-case bound on the curvature and the actual curvature along each step is smaller. The loss falls steadily and the gradient shrinks towards zero. The lemma is the foundation of every convergence proof for gradient descent: summing the guaranteed decreases shows that the smallest gradient seen in k steps is at most √(2L(f(x₀) − f*)/k), however non-convex the function.

::: challenge Gradient descent with step 1/L [easy]
Write `gd(grad, x0, L, steps)` that runs `steps` iterations of gradient descent with step size 1/L from `x0` and returns the final point as a NumPy array.
```python starter
def gd(grad, x0, L, steps):
    return np.asarray(x0, float) - grad(np.asarray(x0, float)) / L
```
```python solution
def gd(grad, x0, L, steps):
    x = np.asarray(x0, float).copy()
    for _ in range(steps):
        x = x - grad(x) / L
    return x
```
```python test
_x = gd(lambda v: np.array([2 * v[0], 20 * v[1]]), [1.0, 1.0], 20.0, 200)
assert np.linalg.norm(_x) < 1e-8, "Converges on a bowl with L = 20."
assert np.allclose(gd(lambda v: 2 * v, [3.0], 2.0, 1), [0.0]), "One exact step when f is a round quadratic."
assert abs(loss(gd(grad, np.zeros(d), L, 200)) - losses[-1]) < 1e-12, "Matches the demo."
"SUCCESS: You implemented gradient descent with the safe step size."
```
Hint: Repeat x = x − grad(x)/L, starting from a copy of x0.
:::

## 2. Convergence rates

How fast gradient descent converges depends on the shape of the function near the minimum. If f is **strongly convex**, curving upwards at least as much as a parabola μ|x|²/2, the error shrinks by a constant factor about (1 − μ/L) each step: **linear convergence**, a straight line on a log plot. If f is convex but flatter than any parabola at the minimum, such as x⁴, the gradient vanishes too fast near the bottom and convergence becomes **sublinear**: the error decreases like a power of k, a curve that bends on a log plot. For a non-convex function, only the gradient is guaranteed to shrink, and the method may end at a saddle or a local minimum.

::: math
\[ \text{strongly convex: } f(x_k) - f^* \le \Big(1 - \frac{\mu}{L}\Big)^k\big(f(x_0) - f^*\big); \qquad \text{convex: } f(x_k) - f^* \le \frac{L|x_0 - x^*|^2}{2k} \]
In code: gradient descent on f = ½(x² + 10y²) (strongly convex, μ = 1, L = 10) and on f = x⁴ + y⁴ (convex, flat at the minimum) with fixed steps; record f − f* for 2,000 steps, plot on a log scale, and measure the slope of log error against k for the first and of log error against log k for the second.
:::

Predict before running: after 2,000 steps, roughly how small will f be for x⁴ + y⁴, starting from (1, 1)?

```python type
def run_gd(gfun, ffun, x0, eta, steps):
    x = np.array(x0, float)
    hist = [ffun(x)]
    for _ in range(steps):
        x = x - eta * gfun(x)
        hist.append(ffun(x))
    return np.array(hist)
f_sc = lambda v: 0.5 * (v[0] ** 2 + 10 * v[1] ** 2)
g_sc = lambda v: np.array([v[0], 10 * v[1]])
f_q4 = lambda v: v[0] ** 4 + v[1] ** 4
g_q4 = lambda v: 4 * v ** 3
h_sc = run_gd(g_sc, f_sc, [1.0, 1.0], 0.1, 2000)
h_q4 = run_gd(g_q4, f_q4, [1.0, 1.0], 0.05, 2000)
k = np.arange(2001)
slope_lin = np.polyfit(k[20:200], np.log(h_sc[20:200]), 1)[0]
slope_pow = np.polyfit(np.log(k[100:]), np.log(h_q4[100:]), 1)[0]
print(f"strongly convex: f after 200 steps {h_sc[200]:.2e}; log-error slope per step {slope_lin:.4f} (predicted 2 log(1 - mu/L) = {2 * math.log(1 - 1 / 10):.4f}, since f is quadratic in the distance)")
print(f"x^4 + y^4: f after 200 steps {h_q4[200]:.2e}, after 2000 steps {h_q4[2000]:.2e}; log-log slope {slope_pow:.3f}")
plt.semilogy(k, h_sc, label="1/2 (x^2 + 10 y^2)")
plt.semilogy(k, h_q4, label="x^4 + y^4")
plt.xlabel("iteration"); plt.ylabel("f - f*"); plt.legend()
plt.show()
```

```output
strongly convex: f after 200 steps 2.49e-19; log-error slope per step -0.2107 (predicted 2 log(1 - mu/L) = -0.2107, since f is quadratic in the distance)
x^4 + y^4: f after 200 steps 2.95e-04, after 2000 steps 3.10e-06; log-log slope -1.977
```

On the strongly convex quadratic the error falls along a straight line on the log scale, by a constant factor per step; the measured slope matches 2 log(1 − μ/L): with step 1/L, each step shrinks the slow coordinate's distance to the minimum by 10%, so f, which is quadratic in that distance, falls by 19% per step, and it is below 10⁻¹⁸ within 200 steps. On x⁴ + y⁴ the error falls quickly at first and then ever more slowly: after 2,000 steps it is still about 3 × 10⁻⁶, and the log-log slope of about −2 shows that the error decreases like 1/k². Near the minimum the function is so flat that the gradient, 4x³, almost vanishes and the steps become tiny. The rate depends not on dimension but on curvature at the bottom.

## 3. The edge of stability

The step size is the one number gradient descent needs. On a function whose curvature is at most L, any step below 2/L makes progress along every eigenvector; above 2/L the component along the steepest direction is multiplied by more than one in size each step and grows. Below that cliff, the best fixed step on a quadratic balances the fastest and slowest directions. A sweep of step sizes on a real problem shows all of this as a sharp edge in the loss after a fixed number of steps.

::: math
\[ e_{k+1} = (I - \eta H)\,e_k: \quad |1 - \eta\lambda_i| < 1\ \forall i \iff 0 < \eta < \frac{2}{\lambda_{\max}}; \qquad \eta^* = \frac{2}{\lambda_{\min} + \lambda_{\max}} \]
In code: least-squares regression with 200 rows and 10 features of different scales; compute λ_max and λ_min of XᵀX/n; for 40 step sizes from 0.05/λ_max to 2.2/λ_max, run 300 steps of gradient descent and record the final loss above its minimum; mark 2/λ_max and the optimal step.
:::

Predict before running: as the step size passes 2/λ_max, will the final loss rise gradually or jump?

```python type
nr, p = 200, 10
Xr = rng.normal(0, 1, (nr, p)) * np.linspace(0.5, 3.0, p)
yr = Xr @ rng.normal(0, 1, p) + rng.normal(0, 0.5, nr)
Hr = Xr.T @ Xr / nr
lam = np.linalg.eigvalsh(Hr)
w_star = np.linalg.solve(Hr, Xr.T @ yr / nr)
f_ls = lambda w: 0.5 * np.mean((Xr @ w - yr) ** 2)
f_min = f_ls(w_star)
etas = np.linspace(0.05, 2.2, 40) / lam[-1]
excess = []
for eta in etas:
    w = np.zeros(p)
    for _ in range(300):
        w = w - eta * (Hr @ w - Xr.T @ yr / nr)
        if not np.all(np.isfinite(w)) or np.linalg.norm(w) > 1e8:
            break
    excess.append(f_ls(w) - f_min if np.all(np.isfinite(w)) else np.inf)
excess = np.array(excess)
best_i = int(np.argmin(excess))
print(f"lambda_min {lam[0]:.4f}, lambda_max {lam[-1]:.4f}, condition number {lam[-1] / lam[0]:.1f}")
print(f"best step in the sweep: {etas[best_i] * lam[-1]:.2f}/lambda_max (theory 2/(lmin + lmax) = {2 / (lam[0] + lam[-1]) * lam[-1]:.2f}/lambda_max), excess loss {excess[best_i]:.2e}")
for frac in (1.9, 1.98, 2.03, 2.1):
    i = int(np.argmin(np.abs(etas * lam[-1] - frac)))
    print(f"step {etas[i] * lam[-1]:.2f}/lambda_max: excess loss after 300 steps {excess[i]:.3e}")
plt.semilogy(etas * lam[-1], np.where(np.isfinite(excess), excess, 1e10))
plt.axvline(2, color="r", linestyle="--")
plt.xlabel("step size x lambda_max"); plt.ylabel("excess loss after 300 steps")
plt.show()
```

```output
lambda_min 0.2057, lambda_max 8.9106, condition number 43.3
best step in the sweep: 1.92/lambda_max (theory 2/(lmin + lmax) = 1.95/lambda_max), excess loss 4.79e-13
step 1.92/lambda_max: excess loss after 300 steps 4.790e-13
step 1.98/lambda_max: excess loss after 300 steps 4.587e-05
step 2.03/lambda_max: excess loss after 300 steps 8.504e+09
step 2.09/lambda_max: excess loss after 300 steps 4.611e+16
```

The excess loss after 300 steps falls as the step grows, reaches its lowest near the theoretical optimum just below 2/λ_max (close to 2 because the condition number is large, so λ_min is small beside λ_max), and then, just past 2/λ_max, it explodes: from tiny values just below the edge to enormous ones just above. The edge is a cliff, not a slope, because the steepest component's multiplier |1 − ηλ_max| passes 1 there and compounds over 300 steps. In practice, this is why learning rates are tuned on a logarithmic grid and then backed off: the best rate sits just below the point where training blows up.

## 4. Stochastic gradient descent

When the loss is an average over n data points, the full gradient costs n gradient evaluations. **Stochastic gradient descent** uses the gradient of a random **mini-batch** of b points instead: an unbiased but noisy estimate, b/n of the cost. With a constant step, SGD converges quickly at first and then jitters in a **noise floor** around the minimum, whose height is proportional to the step size and inversely proportional to the batch size. A **decaying** step size, such as η_k = η₀ / (1 + k/k₀), shrinks the floor over time and lets the iterates settle.

The fair comparison counts gradient evaluations of individual data points, since that is the real cost.

::: math
\[ \hat g_k = \frac1b\sum_{i \in B_k}\nabla f_i(x_k), \quad E[\hat g_k] = \nabla f(x_k), \quad \operatorname{Var}(\hat g_k) \propto \frac1b; \qquad x_{k+1} = x_k - \eta_k\,\hat g_k \]
In code: logistic regression on 20,000 points; full-batch gradient descent versus SGD with batch sizes 10 and 100 at a constant step, and batch 10 with a decaying step; record the loss above its minimum against the number of per-point gradient evaluations, up to 2 × 10⁶ of them (100 passes of the full gradient).
:::

Predict before running: for the same total work, will full-batch gradient descent or SGD with batches of 10 reach a lower loss first?

```python type
N = 20000
Xs = rng.normal(0, 1, (N, d)) * np.array([1.0, 2.0, 0.5, 1.5, 3.0])
ys = (rng.random(N) < 1 / (1 + np.exp(-Xs @ w_true))).astype(float)
def loss_s(w):
    z = Xs @ w
    return np.mean(np.logaddexp(0, z) - ys * z)
def grad_s(w, idx=None):
    A, b_ = (Xs, ys) if idx is None else (Xs[idx], ys[idx])
    return A.T @ (1 / (1 + np.exp(-A @ w)) - b_) / len(b_)
Ls = np.linalg.eigvalsh(Xs.T @ Xs / (4 * N))[-1]
w_opt = np.zeros(d)
for _ in range(3000):
    w_opt = w_opt - grad_s(w_opt) / Ls
f_opt = loss_s(w_opt)
budget = 2_000_000
def run_sgd(batch, eta0, decay=None, seed=0):
    r = np.random.default_rng(seed)
    w = np.zeros(d)
    used, trace, k = 0, [], 0
    while used < budget:
        if batch is None:
            g, used = grad_s(w), used + N
        else:
            g, used = grad_s(w, r.integers(0, N, batch)), used + batch
        eta = eta0 if decay is None else eta0 / (1 + k / decay)
        w = w - eta * g
        k += 1
        if k % max(1, (N // (batch or N))) == 0 or batch is None:
            trace.append((used, loss_s(w) - f_opt))
    return np.array(trace)
runs = {"full batch, step 1/L": run_sgd(None, 1 / Ls), "batch 100, constant step": run_sgd(100, 0.5 / Ls), "batch 10, constant step": run_sgd(10, 0.5 / Ls), "batch 10, decaying step": run_sgd(10, 0.5 / Ls, decay=2000)}
for name, tr in runs.items():
    first_pass = tr[np.searchsorted(tr[:, 0], N)][1]
    print(f"{name:26s}: excess loss after 1 pass {first_pass:.2e}; after 100 passes {tr[-1, 1]:.2e}")
for name, tr in runs.items():
    plt.loglog(tr[:, 0], tr[:, 1], label=name)
plt.xlabel("per-point gradient evaluations"); plt.ylabel("excess loss"); plt.legend()
plt.show()
```

```output
full batch, step 1/L      : excess loss after 1 pass 1.49e-01; after 100 passes 2.91e-03
batch 100, constant step  : excess loss after 1 pass 3.20e-03; after 100 passes 2.31e-04
batch 10, constant step   : excess loss after 1 pass 1.22e-02; after 100 passes 4.30e-03
batch 10, decaying step   : excess loss after 1 pass 4.00e-03; after 100 passes 1.65e-04
```

After one pass through the data, the work of a single full-gradient step, SGD has already cut the excess loss to a few thousandths, while full-batch descent has taken exactly one step and is still at 0.15. Over the whole budget the constant-step SGD runs stall at a noise floor, and the floor is higher for batch 10 than for batch 100, because smaller batches give noisier gradients: batch 10 ends even slightly worse than the 100 full-batch steps. Full-batch descent improves steadily at its linear rate and, given more work, would pass below both floors. The decaying step size lets batch-10 SGD keep descending below its constant-step floor, and it ends with the lowest loss of the four. This is the trade-off behind modern training: SGD is far cheaper per unit of early progress, and since a model only needs to be optimised to the level of its statistical error, the noise floor is often low enough.

::: challenge One epoch of mini-batch SGD [medium]
Write `sgd_epoch(w, X, y, batch, eta, seed)` that shuffles the row indices once with `np.random.default_rng(seed).permutation(len(y))`, then for each consecutive block of `batch` indices takes a step w ← w − η·(logistic-regression gradient on that block), and returns the final w. The gradient on a block A, b is Aᵀ(σ(Aw) − b)/len(b). (The last block may be shorter.)
```python starter
def sgd_epoch(w, X, y, batch, eta, seed):
    w = np.asarray(w, float).copy()
    return w - eta * X.T @ (1 / (1 + np.exp(-X @ w)) - y) / len(y)
```
```python solution
def sgd_epoch(w, X, y, batch, eta, seed):
    w = np.asarray(w, float).copy()
    order = np.random.default_rng(seed).permutation(len(y))
    for start in range(0, len(y), batch):
        idx = order[start:start + batch]
        A, b_ = X[idx], y[idx]
        w = w - eta * A.T @ (1 / (1 + np.exp(-A @ w)) - b_) / len(b_)
    return w
```
```python test
_w_full = np.zeros(d) - 0.5 * (X.T @ (0.5 - yv) / n_obs)
assert np.allclose(sgd_epoch(np.zeros(d), X, yv, n_obs, 0.5, 0), _w_full), "One batch of everything is one full gradient step."
_w = np.zeros(d)
for _e in range(30):
    _w = sgd_epoch(_w, X, yv, 20, 0.05, _e)
assert loss(_w) < loss(np.zeros(d)) - 0.1, "Thirty epochs reduce the loss substantially."
_drop_full = loss(np.zeros(d)) - loss(np.zeros(d) - 0.05 * grad(np.zeros(d)))
_drop_epoch = loss(np.zeros(d)) - loss(sgd_epoch(np.zeros(d), X, yv, 20, 0.05, 3))
assert _drop_epoch > 5 * _drop_full, "An epoch of 15 mini-batch steps makes far more progress than one full step."
assert sgd_epoch(np.zeros(d), X, yv, 7, 0.1, 1).shape == (d,), "Handles a short final block."
"SUCCESS: You implemented an epoch of mini-batch SGD."
```
Hint: Loop `start` over range(0, n, batch) and slice the shuffled order; compute each block's gradient from its own rows.
:::

## 5. What gradient descent converges to

When a problem has many minimisers, the algorithm decides which one is found. In **underdetermined** least squares, with more parameters than data points, infinitely many weight vectors fit the data exactly. Gradient descent started from zero only ever moves in directions spanned by the rows of X (every gradient Xᵀ(Xw − y) lies in that span), so it can never acquire a component outside it. Among all exact fits, the one with no component orthogonal to the rows is the **minimum-norm solution**, X⁺y. Gradient descent from zero therefore converges to it, with no explicit penalty on the norm.

This **implicit regularisation** is one reason heavily over-parameterised models trained by gradient descent can still generalise: the algorithm prefers simple solutions on its own. Stopping early adds more: partway through, the iterate resembles a ridge-regression solution.

::: math
\[ w_0 = 0,\ w_{k+1} = w_k - \eta X^{\mathsf T}(Xw_k - y) \implies w_k \in \operatorname{row}(X) \ \forall k, \qquad w_k \to X^{+}y = \arg\min\{|w| : Xw = y\} \]
In code: 20 data points and 100 features; run gradient descent from zero and from a random start; compare each limit with the pseudoinverse solution, their norms, and the residuals; check how far the random start's limit lies outside the row space.
:::

Predict before running: will gradient descent started from a random point also converge to the minimum-norm solution?

```python type
nu, pu = 20, 100
Xu = rng.normal(0, 1, (nu, pu))
yu = rng.normal(0, 1, nu)
w_pinv = np.linalg.pinv(Xu) @ yu
eta_u = 1 / np.linalg.eigvalsh(Xu @ Xu.T)[-1]
def gd_ls(w0, steps=20000):
    w = w0.copy()
    for _ in range(steps):
        w = w - eta_u * Xu.T @ (Xu @ w - yu)
    return w
w_zero = gd_ls(np.zeros(pu))
w_rand0 = rng.normal(0, 1, pu)
w_rand = gd_ls(w_rand0)
P_row = np.linalg.pinv(Xu) @ Xu
for name, wv in (("from zero", w_zero), ("from random start", w_rand)):
    print(f"{name:18s}: residual {np.linalg.norm(Xu @ wv - yu):.2e}, norm {np.linalg.norm(wv):.4f}, distance to min-norm solution {np.linalg.norm(wv - w_pinv):.2e}")
print(f"minimum-norm solution norm {np.linalg.norm(w_pinv):.4f}")
print(f"random start: component outside the row space at start {np.linalg.norm(w_rand0 - P_row @ w_rand0):.4f}, at the end {np.linalg.norm(w_rand - P_row @ w_rand):.4f}")
```

```output
from zero         : residual 2.47e-16, norm 0.5415, distance to min-norm solution 2.08e-15
from random start : residual 3.95e-15, norm 9.1922, distance to min-norm solution 9.18e+00
minimum-norm solution norm 0.5415
random start: component outside the row space at start 9.1762, at the end 9.1762
```

Both runs fit the 20 data points exactly, with residuals at rounding level, but they find different solutions. The run started from zero converges to the pseudoinverse solution, the exact fit of smallest norm, to many decimal places. The run from a random start ends at a different exact fit with a larger norm: its component outside the row space of X never changes, because no gradient has any component there, so the random start's out-of-span part survives untouched to the end. The algorithm and its starting point, not just the loss function, determine the answer, which is why initialisation schemes matter so much in training neural networks.

## Reference: gradient descent in depth

- L-smooth: |∇f(x) − ∇f(y)| ≤ L|x − y|; step 1/L guarantees f decreases by at least |∇f|²/(2L).
- Rates: strongly convex ⇒ linear, factor (1 − μ/L); convex but flat ⇒ sublinear (x⁴: error ~ 1/k²); non-convex ⇒ gradient → 0.
- Stability: 0 < η < 2/λ_max; best fixed step 2/(λ_min + λ_max); loss explodes just past the edge.
- SGD: unbiased mini-batch gradients; constant step ⇒ noise floor ∝ η/b; decaying steps settle; count per-point gradient evaluations.
- Underdetermined least squares from zero ⇒ minimum-norm solution X⁺y (implicit regularisation); the start matters.

As a transfer task, train a logistic-regression model on 50,000 simulated points with 20 features by SGD, comparing constant learning rates on a logarithmic grid and a step-decay schedule that halves the rate every five epochs. Track training loss and held-out accuracy against epochs, identify the largest stable learning rate, and estimate the noise floor for each batch size you try. Then show that averaging the iterates of the last epoch (Polyak averaging) gives a lower loss than the final iterate. The next lesson adds memory and per-coordinate step sizes: momentum and adaptive steps.
