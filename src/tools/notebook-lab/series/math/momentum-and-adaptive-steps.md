# Momentum and adaptive steps

Plain gradient descent forgets everything at each step: the next move depends only on the gradient at the current point. On a long narrow valley this is wasteful. The gradient points mostly across the valley, so the iterates zigzag from wall to wall while creeping along the floor, and the number of steps grows in proportion to the condition number κ. Two families of improvements fix different parts of this problem, and the optimisers used to train neural networks combine both.

**Momentum** gives the iterate a velocity that accumulates past gradients. Components that keep pointing the same way (along the valley) build up speed; components that flip sign every step (across the valley) cancel. With the right settings, the number of steps falls from about κ to about √κ, a huge gain when κ is in the thousands. **Adaptive** methods give each coordinate its own step size, scaled by the history of that coordinate's gradients, so that steep and shallow directions are both handled without hand tuning. **Adam** combines the two with a correction for the bias of starting from zero.

This lesson builds each method from its update rule, measures its speed-up, and compares how sensitive each is to the choice of learning rate. Prerequisites: [gradient descent in depth](#/notebook-lab?lesson=math-gradient-descent), [Hessians and curvature](#/notebook-lab?lesson=math-hessians) and [walking downhill](#/notebook-lab?lesson=math-walking-downhill). Run the demos in order: the first one imports the libraries the rest use.

## 1. Heavy-ball momentum

**Polyak's heavy-ball method** adds a fraction β of the previous step to the current gradient step: v_{k+1} = β v_k − η ∇f(x_k), x_{k+1} = x_k + v_{k+1}. Physically, it is a ball rolling in the landscape with friction: β near 1 means little friction, so velocity persists. On a quadratic with Hessian eigenvalues between μ and L, the best choices are η = 4/(√L + √μ)² and β = ((√κ − 1)/(√κ + 1))², and the error then shrinks by about (√κ − 1)/(√κ + 1) per step instead of gradient descent's (κ − 1)/(κ + 1). For κ = 10,000 that is the difference between about 1 − 2/100 and 1 − 2/10,000 per step.

::: math
\[ v_{k+1} = \beta v_k - \eta\nabla f(x_k), \quad x_{k+1} = x_k + v_{k+1}; \qquad \eta^* = \frac{4}{(\sqrt L + \sqrt\mu)^2}, \ \beta^* = \Big(\frac{\sqrt\kappa - 1}{\sqrt\kappa + 1}\Big)^2 \]
In code: quadratics in 50 dimensions with eigenvalues spread from 1 to κ for κ = 10, 100, 1,000 and 10,000; count the steps until the distance to the minimum is 10⁻⁶ of its start, for gradient descent with its optimal step and heavy-ball momentum with its optimal parameters.
:::

Predict before running: for κ = 10,000, about how many times fewer steps will momentum need?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

def steps_to_tol(update, x0, tol=1e-6, max_steps=500000):
    x, state = x0.copy(), None
    start = np.linalg.norm(x0)
    for k in range(1, max_steps + 1):
        x, state = update(x, state)
        if np.linalg.norm(x) < tol * start:
            return k
    return max_steps
rows = []
rng = np.random.default_rng(205)
for kappa in (10, 100, 1000, 10000):
    eig = np.linspace(1.0, float(kappa), 50)
    grad = lambda x: eig * x
    mu, L = 1.0, float(kappa)
    x0 = rng.normal(size=50)
    eta_gd = 2 / (mu + L)
    gd_update = lambda x, s: (x - eta_gd * grad(x), None)
    eta_hb = 4 / (math.sqrt(L) + math.sqrt(mu)) ** 2
    beta_hb = ((math.sqrt(kappa) - 1) / (math.sqrt(kappa) + 1)) ** 2
    def hb_update(x, v):
        v = np.zeros_like(x) if v is None else v
        v = beta_hb * v - eta_hb * grad(x)
        return x + v, v
    n_gd = steps_to_tol(gd_update, x0)
    n_hb = steps_to_tol(hb_update, x0)
    rows.append({"kappa": kappa, "GD steps": n_gd, "momentum steps": n_hb, "ratio": n_gd / n_hb, "sqrt(kappa)": math.sqrt(kappa)})
print(pd.DataFrame(rows).round(1).to_string(index=False))
```

```output
 kappa  GD steps  momentum steps  ratio  sqrt(kappa)
    10        60              24    2.5          3.2
   100       551              75    7.3         10.0
  1000      5321             268   19.9         31.6
 10000     59037             965   61.2        100.0
```

Gradient descent's step count grows in proportion to κ, while heavy-ball momentum's grows in proportion to √κ, so the advantage itself grows like √κ: modest for κ = 10, and for κ = 10,000 momentum needs dozens of times fewer steps. The cost per step is the same, one gradient. The catch is that the optimal η and β depend on knowing μ and L, and momentum with poorly chosen parameters can oscillate or diverge; in practice β = 0.9 is a common default, which corresponds to a condition number around 1,500.

::: challenge Heavy-ball step [easy]
Write `heavy_ball(grad, x0, eta, beta, steps)` that runs the heavy-ball method from `x0` with zero initial velocity and returns the final point as a NumPy array.
```python starter
def heavy_ball(grad, x0, eta, beta, steps):
    x = np.asarray(x0, float).copy()
    for _ in range(steps):
        x = x - eta * grad(x)
    return x
```
```python solution
def heavy_ball(grad, x0, eta, beta, steps):
    x = np.asarray(x0, float).copy()
    v = np.zeros_like(x)
    for _ in range(steps):
        v = beta * v - eta * grad(x)
        x = x + v
    return x
```
```python test
_g = lambda v: np.array([1.0, 100.0]) * v
_eta = 4 / (10 + 1) ** 2
_beta = (9 / 11) ** 2
assert np.linalg.norm(heavy_ball(_g, [1.0, 1.0], _eta, _beta, 150)) < 1e-6, "Optimal momentum converges in 150 steps on kappa = 100."
assert np.allclose(heavy_ball(_g, [1.0, 1.0], 0.01, 0.0, 3), [0.99 ** 3, 0.0]), "beta = 0 is plain gradient descent."
_x2 = heavy_ball(lambda v: v, [1.0], 0.5, 0.5, 2)
assert abs(_x2[0] - 0.0) < 1e-12, "Two steps by hand: 1 -> 0.5 -> 0.5 + (0.5*(-0.5) - 0.5*0.5) = 0."
"SUCCESS: You implemented heavy-ball momentum."
```
Hint: Keep a velocity v, update v = βv − η∇f(x), then x = x + v.
:::

## 2. Nesterov acceleration

**Nesterov's accelerated gradient** evaluates the gradient not at the current point but at a "look-ahead" point x + βv, where momentum is about to carry the iterate. That small change lets it correct course before overshooting, and it makes the method provably optimal among first-order methods for smooth convex functions: the error after k steps is O(1/k²), against gradient descent's O(1/k), even when there is no strong convexity at all.

Accelerated methods are not monotone: the loss rises and falls in ripples as the momentum carries the iterate past the minimum and back. A simple fix, **adaptive restart**, resets the velocity to zero whenever the loss increases, which keeps the speed and removes most of the ripples.

::: math
\[ y_k = x_k + \frac{k - 1}{k + 2}(x_k - x_{k-1}), \qquad x_{k+1} = y_k - \frac1L\nabla f(y_k); \qquad f(x_k) - f^* \le \frac{2L|x_0 - x^*|^2}{(k + 1)^2} \]
In code: a quadratic in 100 dimensions with eigenvalues spread from 10⁻³ to 1 (so over 2,000 steps it behaves as if barely strongly convex); 2,000 steps of gradient descent, Nesterov, and Nesterov with restart, all with step 1/L; plot f − f* on log-log axes and report it at 100 and 2,000 steps, and count the steps on which the loss rose (ignoring rounding-level changes).
:::

Predict before running: will Nesterov's loss always decrease from one step to the next?

```python type
p = 100
Q, _ = np.linalg.qr(rng.normal(size=(p, p)))
eigs = np.logspace(-3, 0, p)
A = Q @ np.diag(eigs) @ Q.T
x_star = Q @ rng.normal(size=p)
b_vec = A @ x_star
f_q = lambda x: 0.5 * x @ A @ x - b_vec @ x
f_min = f_q(x_star)
g_q = lambda x: A @ x - b_vec
Lq = eigs[-1]
def run(method, steps=2000):
    x = np.zeros(p); x_prev = x.copy(); hist = []
    k_restart = 0
    for k in range(1, steps + 1):
        if method == "gd":
            x = x - g_q(x) / Lq
        else:
            kk = k - k_restart
            y = x + (kk - 1) / (kk + 2) * (x - x_prev)
            x_new = y - g_q(y) / Lq
            if method == "restart" and f_q(x_new) > f_q(x):
                k_restart = k
                x_new = x - g_q(x) / Lq
            x_prev, x = x, x_new
        hist.append(f_q(x) - f_min)
    return np.array(hist)
hists = {m: run(m) for m in ("gd", "nesterov", "restart")}
for m, h in hists.items():
    ups = int(np.sum((np.diff(h) > 0) & (h[:-1] > 1e-12)))
    print(f"{m:9s}: f - f* after 100 steps {h[99]:.3e}, after 2000 {h[-1]:.3e}; steps where the loss rose: {ups}")
for m, h in hists.items():
    plt.loglog(np.arange(1, 2001), h, label=m)
plt.xlabel("step"); plt.ylabel("f - f*"); plt.legend()
plt.show()
```

```output
gd       : f - f* after 100 steps 2.313e-02, after 2000 2.718e-05; steps where the loss rose: 0
nesterov : f - f* after 100 steps 2.091e-04, after 2000 1.331e-09; steps where the loss rose: 699
restart  : f - f* after 100 steps 2.091e-04, after 2000 -8.882e-16; steps where the loss rose: 0
```

Nesterov's method reaches a far lower loss than gradient descent with the same step size and the same number of gradients, and on the log-log plot its curve falls with roughly twice the slope. Its loss is not monotone: on hundreds of steps it rises, in the visible ripples, as momentum carries the iterate past the bottom of the valley. With adaptive restart, the ripples are cut off before the loss can rise, so it falls on every step, and the restarted method ends far lower still, at the level of rounding error. Gradient descent never increases the loss, but it stays orders of magnitude behind.

## 3. Per-coordinate step sizes: AdaGrad and RMSProp

When different coordinates have gradients of very different sizes, a single learning rate cannot suit them all: it must be small enough for the steepest coordinate, which makes it far too small for the others. **AdaGrad** divides each coordinate's step by the square root of the sum of that coordinate's past squared gradients, so coordinates with large gradients get small steps and rare or small ones get large steps. Its steps shrink forever, which can stall long runs. **RMSProp** replaces the sum with an exponentially weighted average, so the scaling tracks recent gradients and the step does not decay to zero.

On a diagonal quadratic, dividing by the gradient's magnitude roughly undoes the differences in curvature, which is why adaptive methods are much less sensitive to feature scaling.

::: math
\[ \text{AdaGrad: } G_k = G_{k-1} + g_k^2, \quad x_{k+1} = x_k - \frac{\eta}{\sqrt{G_k} + \epsilon}\odot g_k; \qquad \text{RMSProp: } S_k = \rho S_{k-1} + (1 - \rho)\,g_k^2, \quad x_{k+1} = x_k - \frac{\eta}{\sqrt{S_k} + \epsilon}\odot g_k \]
In code: f = Σ cᵢ xᵢ² / 2 with curvatures cᵢ spread from 1 to 10⁴ over 20 coordinates; for each method find the best learning rate on a grid, then report the loss after 500 steps; check what each coordinate's effective step size became.
:::

Predict before running: will RMSProp beat gradient descent with gradient descent's best learning rate?

```python type
c = np.logspace(0, 4, 20)
f_d = lambda x: 0.5 * np.sum(c * x ** 2)
g_d = lambda x: c * x
x_start = np.ones(20)
def optimise(method, eta, steps=500, rho=0.9, eps=1e-8):
    x = x_start.copy(); G = np.zeros(20)
    for _ in range(steps):
        g = g_d(x)
        if method == "gd":
            x = x - eta * g
        elif method == "adagrad":
            G = G + g * g
            x = x - eta * g / (np.sqrt(G) + eps)
        elif method == "rmsprop":
            G = rho * G + (1 - rho) * g * g
            x = x - eta * g / (np.sqrt(G) + eps)
        if not np.all(np.isfinite(x)):
            return np.inf, G
    return f_d(x), G
grid = np.logspace(-6, 1, 57)
for method in ("gd", "adagrad", "rmsprop"):
    results = [(optimise(method, e)[0], e) for e in grid]
    best_f, best_eta = min(results)
    print(f"{method:8s}: best learning rate {best_eta:.2e}, loss after 500 steps {best_f:.3e}")
_, G_rms = optimise("rmsprop", 1e-2)
eff = 1e-2 / (np.sqrt(G_rms) + 1e-8)
print(f"RMSProp effective step on the flattest coordinate (c=1): {eff[0]:.3e}; on the steepest (c=1e4): {eff[-1]:.3e}")
```

```output
gd      : best learning rate 1.78e-04, loss after 500 steps 5.045e+00
adagrad : best learning rate 7.50e-01, loss after 500 steps 0.000e+00
rmsprop : best learning rate 2.37e-03, loss after 500 steps 7.185e-39
RMSProp effective step on the flattest coordinate (c=1): 2.000e+00; on the steepest (c=1e4): 2.000e-04
```

Gradient descent's best learning rate is tied to the steepest coordinate, about 1/10⁴, so the flattest coordinates barely move in 500 steps and the loss stays high. AdaGrad and RMSProp drive the loss to zero within rounding, because each coordinate's step is scaled by the size of its own gradients. The effective step sizes show it: RMSProp's step on the flattest coordinate is exactly 10⁴ times its step on the steepest, the inverse ratio of their curvatures. On a diagonal quadratic like this, per-coordinate scaling undoes the curvature perfectly; when the valley is tilted relative to the coordinate axes, so that the Hessian is not diagonal, no per-coordinate scaling can, and the advantage shrinks.

## 4. Adam

**Adam** (adaptive moment estimation) keeps two running averages: m, an exponentially weighted mean of past gradients (momentum, with weight β₁ = 0.9), and v, a weighted mean of past squared gradients (RMSProp scaling, β₂ = 0.999). Both start at zero, so in early steps they are biased towards zero: after one step, m = 0.1 g, not g. Adam divides each by (1 − βᵏ) to correct this **bias**. The update is the corrected mean divided by the square root of the corrected second moment: roughly the sign of a smoothed gradient, with a step of about η in each coordinate.

The demo implements Adam with and without bias correction on the Rosenbrock function and shows the size of the first steps in each case.

::: math
\[ m_k = \beta_1 m_{k-1} + (1 - \beta_1)g_k, \quad v_k = \beta_2 v_{k-1} + (1 - \beta_2)g_k^2, \quad \hat m_k = \frac{m_k}{1 - \beta_1^k}, \quad \hat v_k = \frac{v_k}{1 - \beta_2^k}, \quad x_{k+1} = x_k - \frac{\eta\,\hat m_k}{\sqrt{\hat v_k} + \epsilon} \]
In code: Adam on the Rosenbrock function from (−1.2, 1) with η = 0.01 for 20,000 steps; print the size of the first three steps with and without bias correction; report the final distance to (1, 1) and the loss for both, and for RMSProp and heavy-ball momentum with tuned rates.
:::

Predict before running: without bias correction, will Adam's very first step be larger or smaller than η?

```python type
rosen = lambda v: (1 - v[0]) ** 2 + 100 * (v[1] - v[0] ** 2) ** 2
rosen_g = lambda v: np.array([-2 * (1 - v[0]) - 400 * v[0] * (v[1] - v[0] ** 2), 200 * (v[1] - v[0] ** 2)])
def adam(grad, x0, eta=0.01, b1=0.9, b2=0.999, eps=1e-8, steps=20000, correct=True):
    x = np.array(x0, float); m = np.zeros_like(x); v = np.zeros_like(x); step_sizes = []
    for k in range(1, steps + 1):
        g = grad(x)
        m = b1 * m + (1 - b1) * g
        v = b2 * v + (1 - b2) * g * g
        mh, vh = (m / (1 - b1 ** k), v / (1 - b2 ** k)) if correct else (m, v)
        step = eta * mh / (np.sqrt(vh) + eps)
        x = x - step
        if k <= 3:
            step_sizes.append(np.abs(step))
    return x, step_sizes
for corr in (True, False):
    xa, ss = adam(rosen_g, [-1.2, 1.0], correct=corr)
    label = "with bias correction" if corr else "without correction"
    print(f"Adam {label:20s}: first step sizes per coordinate {[s.round(5).tolist() for s in ss]}")
    print(f"   final point {xa.round(5)}, distance to (1,1) {np.linalg.norm(xa - 1):.2e}, loss {rosen(xa):.2e}")
def rms(grad, x0, eta, steps=20000, rho=0.9, eps=1e-8):
    x = np.array(x0, float); S = np.zeros_like(x)
    for _ in range(steps):
        g = grad(x); S = rho * S + (1 - rho) * g * g; x = x - eta * g / (np.sqrt(S) + eps)
    return x
def hb(grad, x0, eta, beta=0.9, steps=20000):
    x = np.array(x0, float); v = np.zeros_like(x)
    for _ in range(steps):
        v = beta * v - eta * grad(x); x = x + v
        if not np.all(np.isfinite(x)):
            return x
    return x
best_rms = min(((rosen(rms(rosen_g, [-1.2, 1.0], e)), e) for e in (1e-4, 3e-4, 1e-3, 3e-3)))
best_hb = min(((rosen(hb(rosen_g, [-1.2, 1.0], e)), e) for e in (1e-5, 3e-5, 1e-4, 2e-4) if np.isfinite(rosen(hb(rosen_g, [-1.2, 1.0], e)))))
print(f"RMSProp best rate {best_rms[1]:.0e}: loss {best_rms[0]:.2e}; heavy ball (beta 0.9) best rate {best_hb[1]:.0e}: loss {best_hb[0]:.2e}")
```

```output
Adam with bias correction: first step sizes per coordinate [[0.01, 0.01], [0.00997, 0.00997], [0.00991, 0.00992]]
   final point [0.99998 0.99995], distance to (1,1) 5.61e-05, loss 1.08e-09
Adam without correction  : first step sizes per coordinate [[0.03162, 0.03162], [0.04172, 0.0418], [0.04582, 0.04605]]
   final point [0.99998 0.99996], distance to (1,1) 5.03e-05, loss 8.58e-10
RMSProp best rate 3e-04: loss 2.03e-05; heavy ball (beta 0.9) best rate 2e-04: loss 1.64e-15
```

With bias correction, Adam's first steps are about η = 0.01 in each coordinate, as intended: the corrected first and second moments are both just the first gradient and its square, so their ratio is ±1. Without correction, the first step is 0.1g / √(0.001 g²) ≈ 3.16 times η, because the second moment is biased far more strongly towards zero than the first (β₂ is closer to 1); early steps are too large, which in deep networks can be destabilising. Both versions reach the Rosenbrock minimum to about four decimal places, Adam's roughly constant-size steps carrying it along the curved valley. With its learning rate tuned, heavy-ball momentum does even better here, reaching a loss near 10⁻¹⁵, while RMSProp's constant normalised steps leave it jittering at a loss around 10⁻⁵. Which method wins depends on tuning, which the next section examines.

::: challenge One Adam step [medium]
Write `adam_step(x, g, m, v, k, eta=0.01, b1=0.9, b2=0.999, eps=1e-8)` performing step number k (starting at 1) of Adam with bias correction, returning the tuple `(x_new, m_new, v_new)`.
```python starter
def adam_step(x, g, m, v, k, eta=0.01, b1=0.9, b2=0.999, eps=1e-8):
    return (x - eta * g, m, v)
```
```python solution
def adam_step(x, g, m, v, k, eta=0.01, b1=0.9, b2=0.999, eps=1e-8):
    m = b1 * m + (1 - b1) * g
    v = b2 * v + (1 - b2) * g * g
    mh = m / (1 - b1 ** k)
    vh = v / (1 - b2 ** k)
    return (x - eta * mh / (np.sqrt(vh) + eps), m, v)
```
```python test
_x, _m, _v = adam_step(np.array([1.0, -2.0]), np.array([4.0, -0.001]), np.zeros(2), np.zeros(2), 1)
assert np.allclose(_x, [0.99, -1.99], atol=1e-6), "First step is eta times the sign of the gradient."
assert np.allclose(_m, [0.4, -0.0001]) and np.allclose(_v, [0.016, 1e-9]), "Moment estimates updated."
_xx, _mm, _vv = np.array([-1.2, 1.0]), np.zeros(2), np.zeros(2)
for _k in range(1, 4):
    _xx, _mm, _vv = adam_step(_xx, rosen_g(_xx), _mm, _vv, _k)
assert np.allclose(_xx, adam(rosen_g, [-1.2, 1.0], steps=3)[0]), "Matches the demo's Adam after three steps."
"SUCCESS: You implemented an Adam step with bias correction."
```
Hint: Update m and v first, divide by (1 − β₁ᵏ) and (1 − β₂ᵏ), then step by η·m̂/(√v̂ + ε).
:::

## 5. Sensitivity to the learning rate

Speed on a tuned problem is only half the story. In practice the learning rate is chosen by trial, so a method whose good rates span a wide range is easier to use. Gradient descent and momentum have a hard ceiling at 2/λ_max (or a little higher with momentum) and work well only within a factor of a few below it. Adaptive methods normalise the step by the gradient's size, so the learning rate directly sets a step length in parameter space, which is much less problem-dependent.

The demo sweeps learning rates over seven orders of magnitude on a logistic-regression problem with badly scaled features and records, for each method, the final loss and how wide the range of "good" rates is.

::: math
\[ \text{good range} = \Big\{\eta : f(x_{K}(\eta)) - f^* \le 10^{-3}\Big\}, \qquad \text{width} = \log_{10}\frac{\eta_{\max}}{\eta_{\min}} \]
In code: logistic regression with 1,000 points and 10 features scaled from 0.1 to 100; for gradient descent, heavy ball (β = 0.9), RMSProp and Adam, run 1,000 full-batch steps at each of 29 learning rates from 10⁻⁶ to 1; record the excess loss and the width, in decades, of the range of rates that reach within 10⁻³ of the minimum.
:::

Predict before running: which method will have the widest range of good learning rates?

```python type
nl, pl = 1000, 10
Xl = rng.normal(0, 1, (nl, pl)) * np.logspace(-1, 2, pl)
wl_true = rng.normal(0, 1, pl) / np.logspace(-1, 2, pl)
yl = (rng.random(nl) < 1 / (1 + np.exp(-Xl @ wl_true))).astype(float)
def f_l(w):
    z = Xl @ w
    return np.mean(np.logaddexp(0, z) - yl * z)
def g_l(w):
    return Xl.T @ (1 / (1 + np.exp(-Xl @ w)) - yl) / nl
w_best = np.zeros(pl)
from scipy import optimize
w_best = optimize.minimize(f_l, w_best, jac=g_l, method="BFGS", options={"gtol": 1e-10, "maxiter": 10000}).x
f_best = f_l(w_best)
def train(method, eta, steps=1000):
    w = np.zeros(pl); m = np.zeros(pl); v = np.zeros(pl)
    with np.errstate(all="ignore"):
        for k in range(1, steps + 1):
            g = g_l(w)
            if method == "GD":
                w = w - eta * g
            elif method == "heavy ball":
                m = 0.9 * m - eta * g; w = w + m
            elif method == "RMSProp":
                v = 0.9 * v + 0.1 * g * g; w = w - eta * g / (np.sqrt(v) + 1e-8)
            else:
                m = 0.9 * m + 0.1 * g; v = 0.999 * v + 0.001 * g * g
                w = w - eta * (m / (1 - 0.9 ** k)) / (np.sqrt(v / (1 - 0.999 ** k)) + 1e-8)
            if not np.all(np.isfinite(w)):
                return np.inf
        return f_l(w) - f_best
etas = np.logspace(-6, 0, 29)
rows = []
for method in ("GD", "heavy ball", "RMSProp", "Adam"):
    ex = np.array([train(method, e) for e in etas])
    good = etas[ex < 1e-3]
    width = math.log10(good.max() / good.min()) if len(good) > 1 else 0.0
    rows.append({"method": method, "best excess loss": np.nanmin(ex), "best rate": etas[int(np.argmin(ex))], "good rates": f"{good.min():.1e} to {good.max():.1e}" if len(good) else "none", "width (decades)": width})
    plt.loglog(etas, np.where(np.isfinite(ex), np.maximum(ex, 1e-12), 10), label=method)
print(pd.DataFrame(rows).to_string(index=False, float_format=lambda v: f"{v:.2e}"))
plt.xlabel("learning rate"); plt.ylabel("excess loss after 1000 steps"); plt.legend()
plt.show()
```

```output
    method  best excess loss  best rate         good rates  width (decades)
        GD          1.72e-01   6.11e-04               none         0.00e+00
heavy ball          9.33e-02   1.64e-03               none         0.00e+00
   RMSProp          1.86e-02   7.20e-03               none         0.00e+00
      Adam          1.88e-12   5.18e-02 1.9e-02 to 8.5e-02         6.43e-01
```

The table and plot show the practical difference. On these badly scaled features, no learning rate lets gradient descent get within 10⁻³ of the minimum in 1,000 steps: the stability limit set by the largest-scale feature keeps the small-scale features almost still. Heavy-ball momentum gets closer but shares the same ceiling and also fails. RMSProp, normalising each coordinate, does better again but its constant-size steps jitter, and it stops about 0.02 above the minimum. Only Adam, which combines the normalisation with momentum's averaging and bias correction, reaches the minimum, to about 10⁻¹², and it does so over a band of learning rates about two-thirds of a decade wide. This robustness, more than raw speed on a tuned problem, is why Adam became the default optimiser for training neural networks.

## Reference: momentum and adaptive steps

- Heavy ball: v ← βv − η∇f, x ← x + v; optimal on quadratics η = 4/(√L + √μ)², β = ((√κ − 1)/(√κ + 1))²; steps ~ √κ instead of κ.
- Nesterov: gradient at the look-ahead point; O(1/k²) on smooth convex problems; non-monotone; adaptive restart when the loss rises.
- AdaGrad divides by √(Σg²) per coordinate (steps shrink forever); RMSProp by √(EMA of g²).
- Adam: EMAs of g (β₁ = 0.9) and g² (β₂ = 0.999) with bias correction 1/(1 − βᵏ); first step ≈ η per coordinate.
- Adaptive methods are less sensitive to feature scaling and to the learning rate.

As a transfer task, train a small two-layer neural network (10 inputs, 32 hidden tanh units, 1 output) on a simulated regression problem with mini-batch SGD, SGD with momentum 0.9, RMSProp and Adam. For each, sweep the learning rate over a logarithmic grid, plot the final training loss against the rate, and report the width of the range of good rates. Then add a learning-rate warm-up (linearly increasing over the first 100 steps) to Adam without bias correction and check whether it fixes the oversized early steps. The next lesson uses curvature directly: Newton's method for optimisation.
