# Joint distributions and covariance

Interesting questions usually involve more than one random quantity: height and weight, the returns of two stocks, the temperature and the demand for electricity, a test score and a later exam result. Knowing each one's distribution separately is not enough; we need to know how they vary *together*. The **joint distribution** of X and Y gives the probability of every combination of values. From it we can recover each variable's own distribution, the **marginal**, compute conditional distributions, and measure how strongly the two move together with **covariance** and **correlation**.

This lesson builds joint distributions from a table and from simulation. It shows that correlation measures only straight-line association, and that variables can be strongly dependent with zero correlation. It generates correlated normal variables with a **Cholesky factor**, uses the bivariate normal to explain **regression to the mean**, uses covariance matrices to find the least risky mix of two investments, and finds the distribution of a sum by **convolution**.

Prerequisites: [independence](#/notebook-lab?lesson=math-independence), [variance and standard deviation](#/notebook-lab?lesson=math-variance) and [the normal distribution](#/notebook-lab?lesson=math-the-normal-distribution). Run the demos in order: the first one imports the libraries the rest use.

## 1. Joint tables, marginals and conditionals

For discrete X and Y, the joint pmf p(x, y) = P(X = x and Y = y) is a table that sums to 1. Adding across a row gives the **marginal** distribution of X, p_X(x) = Σ_y p(x, y); adding down a column gives that of Y. Dividing a row by its total gives the **conditional distribution** of Y given X = x, p(y | x) = p(x, y)/p_X(x). X and Y are independent exactly when every cell is the product of its row and column totals.

Roll two dice and let X be the smaller value and Y the larger. The joint table has zeros below the diagonal (the minimum cannot exceed the maximum), probability 1/36 on the diagonal (doubles) and 2/36 above it (two orders). The marginals are lopsided: the maximum is most likely 6 and the minimum most likely 1. The conditional distributions change from row to row, so X and Y are dependent.

::: math
\[ p_X(x) = \sum_y p(x, y), \qquad p(y \mid x) = \frac{p(x, y)}{p_X(x)}, \qquad X \perp Y \iff p(x, y) = p_X(x)\,p_Y(y) \text{ for all } x, y \]
In code: build the joint table of (min, max) for two dice with `Fraction`, compute both marginals, the conditional distribution of the maximum given the minimum is 3, and check whether the table factorises.
:::

Predict before running: given that the smaller die shows 3, what is the probability that the larger shows 3 too?

```python type
import math
import itertools
from fractions import Fraction
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats

joint = [[Fraction(0)] * 6 for _ in range(6)]
for a, b in itertools.product(range(1, 7), repeat=2):
    joint[min(a, b) - 1][max(a, b) - 1] += Fraction(1, 36)
print("joint p(min, max) x 36:")
for i in range(6):
    print(f"  min {i + 1}: " + " ".join(f"{int(joint[i][j] * 36):2d}" for j in range(6)))
p_min = [sum(row) for row in joint]
p_max = [sum(joint[i][j] for i in range(6)) for j in range(6)]
print("P(min = k):", " ".join(str(p) for p in p_min))
print("P(max = k):", " ".join(str(p) for p in p_max))
print("P(max = k | min = 3):", " ".join(str(joint[2][j] / p_min[2]) for j in range(6)))
print("factorises:", all(joint[i][j] == p_min[i] * p_max[j] for i in range(6) for j in range(6)))
```

```output
joint p(min, max) x 36:
  min 1:  1  2  2  2  2  2
  min 2:  0  1  2  2  2  2
  min 3:  0  0  1  2  2  2
  min 4:  0  0  0  1  2  2
  min 5:  0  0  0  0  1  2
  min 6:  0  0  0  0  0  1
P(min = k): 11/36 1/4 7/36 5/36 1/12 1/36
P(max = k): 1/36 1/12 5/36 7/36 1/4 11/36
P(max = k | min = 3): 0 0 1/7 2/7 2/7 2/7
factorises: False
```

The joint table has 1s on the diagonal, 2s above it and 0s below (in units of 1/36). The minimum's marginal falls from 11/36 at 1 to 1/36 at 6, and the maximum's rises from 1/36 to 11/36. Given that the minimum is 3, the maximum is 3 with probability 1/7 and each of 4, 5 and 6 with probability 2/7: the row for min = 3 has total 7/36. The table does not factorise, so the minimum and maximum are dependent, as they must be.

::: challenge Marginals from a joint table [easy]
Write `marginals(table)` returning two lists: the row sums (marginal of X) and the column sums (marginal of Y) of a joint probability table given as a list of rows. Then write `independent(table)` returning True if every cell equals the product of its row and column sums (use exact comparison; the tests use `Fraction`).
```python starter
def marginals(table):
    return [sum(r) for r in table], [sum(r) for r in table]
def independent(table):
    return True
```
```python solution
def marginals(table):
    rows = [sum(r) for r in table]
    cols = [sum(table[i][j] for i in range(len(table))) for j in range(len(table[0]))]
    return rows, cols
def independent(table):
    rows, cols = marginals(table)
    return all(table[i][j] == rows[i] * cols[j] for i in range(len(rows)) for j in range(len(cols)))
```
```python test
_r, _c = marginals(joint)
assert _r == p_min and _c == p_max, "The dice table."
assert not independent(joint), "Min and max are dependent."
_t = [[Fraction(1, 6), Fraction(1, 3)], [Fraction(1, 6), Fraction(1, 3)]]
assert independent(_t) and marginals(_t) == ([Fraction(1, 2), Fraction(1, 2)], [Fraction(1, 3), Fraction(2, 3)]), "An independent table."
"SUCCESS: You computed marginals and tested independence."
```
Hint: Row sums are `sum(row)`; column j's sum adds `table[i][j]` over i. Independence compares every cell with the product of its margins.
:::

## 2. Covariance, correlation, and what they miss

The **covariance** Cov(X, Y) = E[(X − μ_X)(Y − μ_Y)] = E[XY] − μ_Xμ_Y is positive when X and Y tend to be above their means together, negative when one tends to be high while the other is low. Its size depends on units, so the **correlation** ρ = Cov(X, Y)/(σ_Xσ_Y) rescales it to lie between −1 and 1, with ±1 only when Y is an exact straight-line function of X. Independent variables have zero covariance.

The converse fails: zero correlation does not mean independence. Correlation measures only *linear* association. If X is symmetric about 0 and Y = X², then Y is completely determined by X, yet their correlation is exactly 0, because the positive and negative halves cancel. Four data sets with the same means, variances and correlation can look completely different when plotted, which is why scatter plots come before correlation coefficients.

::: math
\[ \operatorname{Cov}(X, Y) = E[XY] - \mu_X \mu_Y, \qquad \rho = \frac{\operatorname{Cov}(X, Y)}{\sigma_X \sigma_Y} \in [-1, 1] \]
In code: compute the covariance and correlation of min and max for two dice exactly from the joint table; then simulate X uniform on [−1, 1] with Y = X², and a noisy circle, and show near-zero correlations for strongly dependent variables, with a measure of dependence that does detect them.
:::

Predict before running: what is the correlation between the minimum and maximum of two dice?

```python type
vals = range(1, 7)
E_min = sum((i + 1) * p_min[i] for i in range(6)); E_max = sum((j + 1) * p_max[j] for j in range(6))
E_prod = sum((i + 1) * (j + 1) * joint[i][j] for i in range(6) for j in range(6))
var_min = sum((i + 1) ** 2 * p_min[i] for i in range(6)) - E_min ** 2
var_max = sum((j + 1) ** 2 * p_max[j] for j in range(6)) - E_max ** 2
cov = E_prod - E_min * E_max
print(f"E[min] = {E_min}, E[max] = {E_max}, Cov = {cov} = {float(cov):.4f}, correlation {float(cov) / math.sqrt(var_min * var_max):.4f}")
rng = np.random.default_rng(29)
x = rng.uniform(-1, 1, 20_000)
y = x ** 2
theta = rng.uniform(0, 2 * np.pi, 20_000)
cx, cy = np.cos(theta) + rng.normal(0, 0.05, 20_000), np.sin(theta) + rng.normal(0, 0.05, 20_000)
def binned_dependence(a, b, bins=10):
    edges = np.quantile(a, np.linspace(0, 1, bins + 1))
    idx = np.clip(np.searchsorted(edges, a, side="right") - 1, 0, bins - 1)
    means = np.array([b[idx == k].mean() for k in range(bins)])
    sds = np.array([b[idx == k].std() for k in range(bins)])
    return np.std(means) / b.std(), sds.min() / b.std(), sds.max() / b.std()
for name, (a, b) in (("Y = X^2", (x, y)), ("noisy circle", (cx, cy))):
    shift, lo, hi = binned_dependence(a, b)
    print(f"{name:13s}: correlation {np.corrcoef(a, b)[0, 1]:+.4f}; spread of E[Y | X bin] {shift:.3f} sd; sd of Y within a bin ranges {lo:.3f} to {hi:.3f} sd")
```

```output
E[min] = 91/36, E[max] = 161/36, Cov = 1225/1296 = 0.9452, correlation 0.4795
Y = X^2      : correlation -0.0022; spread of E[Y | X bin] 0.975 sd; sd of Y within a bin ranges 0.035 to 0.349 sd
noisy circle : correlation -0.0048; spread of E[Y | X bin] 0.024 sd; sd of Y within a bin ranges 0.332 to 1.381 sd
```

The minimum and maximum have covariance 1225/1296 ≈ 0.945 and correlation about 0.48: a high minimum tends to go with a high maximum. For Y = X² the correlation is essentially zero, yet the conditional mean of Y changes strongly from bin to bin of X, and within a bin Y hardly varies at all. For points on a noisy circle the correlation is also about zero and the conditional mean of Y does not change with X either, but the conditional *spread* does: when X is near ±1, Y is pinned near 0, and when X is near 0, Y is near ±1, so the within-bin spread ranges from about a third of the overall spread to 1.4 times it. Knowing X tells you about Y, just not through a straight-line trend. Zero correlation rules out only a linear trend.

## 3. Correlated normals and regression to the mean

The **bivariate normal** distribution is the joint distribution of two normal variables with correlation ρ. To simulate it, start with two independent standard normals Z₁ and Z₂ and set X = Z₁ and Y = ρZ₁ + √(1 − ρ²)Z₂. In matrix form this multiplies the vector (Z₁, Z₂) by the **Cholesky factor** L of the covariance matrix, Σ = LLᵀ, which is how correlated noise is generated for simulations of portfolios, weather and sensor networks.

For the bivariate normal the conditional mean is a straight line: E[Y | X = x] = μ_Y + ρ(σ_Y/σ_X)(x − μ_X). Measured in standard deviations, the predicted Y is only ρ times as far from its mean as x is. This is **regression to the mean**, discovered by Francis Galton with the heights of parents and children: very tall parents have tall children, but on average less extremely tall. It explains why a sports team after a record season tends to do worse, and why patients enrolled in a trial because their blood pressure was unusually high tend to improve even without treatment.

::: math
\[ \Sigma = \begin{pmatrix} \sigma_X^2 & \rho\sigma_X\sigma_Y \\ \rho\sigma_X\sigma_Y & \sigma_Y^2 \end{pmatrix} = L L^T, \quad \begin{pmatrix} X \\ Y \end{pmatrix} = \mu + L \begin{pmatrix} Z_1 \\ Z_2 \end{pmatrix}; \qquad E[Y \mid X = x] = \mu_Y + \rho\frac{\sigma_Y}{\sigma_X}(x - \mu_X) \]
In code: generate 200,000 (parent, child) height pairs with means 175 cm, standard deviations 7 cm and correlation 0.5 using `np.linalg.cholesky`; check the sample covariance; compare the children of parents above 189 cm with the regression prediction; and simulate a test–retest study.
:::

Predict before running: parents who are at least 2 standard deviations tall (189 cm or more) have children of what average height?

```python type
mu = np.array([175.0, 175.0])
Sigma = np.array([[49.0, 0.5 * 49], [0.5 * 49, 49.0]])
L = np.linalg.cholesky(Sigma)
Z = rng.standard_normal((2, 200_000))
parent, child = mu[:, None] + L @ Z
print("Cholesky factor:\n", np.round(L, 3))
print("sample covariance:\n", np.round(np.cov(parent, child), 2))
tall = parent >= 189
print(f"parents >= 189 cm: {tall.sum():,}, mean parent {parent[tall].mean():.1f}, mean child {child[tall].mean():.1f}, regression predicts {175 + 0.5 * (parent[tall].mean() - 175):.1f}")
true_bp = rng.normal(130, 10, 100_000)
visit1 = true_bp + rng.normal(0, 8, 100_000)
visit2 = true_bp + rng.normal(0, 8, 100_000)
enrolled = visit1 > 150
print(f"blood pressure: enrolled at visit 1 mean {visit1[enrolled].mean():.1f}; same people at visit 2 (no treatment) {visit2[enrolled].mean():.1f}")
```

```output
Cholesky factor:
 [[7.    0.   ]
 [3.5   6.062]]
sample covariance:
 [[49.1  24.36]
 [24.36 48.89]]
parents >= 189 cm: 4,566, mean parent 191.6, mean child 183.2, regression predicts 183.3
blood pressure: enrolled at visit 1 mean 155.5; same people at visit 2 (no treatment) 145.4
```

The Cholesky factor has rows (7, 0) and (3.5, 6.06), and the sample covariance matrix matches Σ to within a few hundredths. Parents of 189 cm or more average about 191.6 cm, and their children average about 183.2 cm: tall, but only half as far above average, exactly as ρ = 0.5 predicts. In the blood pressure study, people enrolled because their first reading was above 150 average about 155.5 at enrolment and about 145.4 at the second visit, with no treatment at all. Part of what made them qualify was measurement noise, which does not repeat. A trial without a control group would credit the treatment with this improvement.

## 4. Covariance matrices and the least risky mix

For a combination w₁X₁ + … + wₙXₙ, written w·X, the variance is wᵀΣw, where Σ is the **covariance matrix** of the X's: its diagonal holds the variances, its off-diagonal entries the covariances. Every variance of a combination must be non-negative, so Σ is always positive semidefinite, which is why it has a Cholesky factor.

With two investments of standard deviations σ₁ and σ₂ and correlation ρ, the fraction w in the first that minimises the portfolio's variance is w* = (σ₂² − ρσ₁σ₂)/(σ₁² + σ₂² − 2ρσ₁σ₂). When the correlation is low, the minimum-variance mix is less risky than either investment alone. This is the core of Harry Markowitz's 1952 portfolio theory, which won the Nobel prize in economics.

::: math
\[ \operatorname{Var}(w^T X) = w^T \Sigma w, \qquad w^* = \frac{\sigma_2^2 - \rho\sigma_1\sigma_2}{\sigma_1^2 + \sigma_2^2 - 2\rho\sigma_1\sigma_2} \]
In code: for a stock fund (σ = 18%) and a bond fund (σ = 6%) with correlation 0.2, compute the portfolio standard deviation for weights from 0 to 1 using wᵀΣw, find the minimum by search and by formula, and check by simulating returns with the Cholesky factor.
:::

Predict before running: is the least risky mix less risky than holding only the bond fund?

```python type
s1, s2, rho = 0.18, 0.06, 0.2
S = np.array([[s1 ** 2, rho * s1 * s2], [rho * s1 * s2, s2 ** 2]])
ws = np.linspace(0, 1, 1001)
sds = np.array([math.sqrt(np.array([w, 1 - w]) @ S @ np.array([w, 1 - w])) for w in ws])
w_formula = (s2 ** 2 - rho * s1 * s2) / (s1 ** 2 + s2 ** 2 - 2 * rho * s1 * s2)
print(f"minimum by search: w = {ws[sds.argmin()]:.3f}, sd {sds.min():.4f}; formula w* = {w_formula:.3f}")
print(f"all bonds: sd {s2:.4f}; all stocks: sd {s1:.4f}")
R = np.linalg.cholesky(S) @ rng.standard_normal((2, 400_000))
port = w_formula * R[0] + (1 - w_formula) * R[1]
print(f"simulated sd of the minimum-variance mix: {port.std():.4f}")
```

```output
minimum by search: w = 0.045, sd 0.0595; formula w* = 0.045
all bonds: sd 0.0600; all stocks: sd 0.1800
simulated sd of the minimum-variance mix: 0.0595
```

The least risky mix puts about 4.5% in the stock fund and the rest in bonds, with a standard deviation of about 5.95%, slightly below the bond fund's 6%. Adding a little of the much riskier stock fund *reduces* risk, because its movements are only weakly related to the bonds' and partly cancel theirs. The simulated returns confirm the formula. With correlation 0.2 the gain is small; with negative correlation it would be large.

::: challenge The minimum-variance mix [medium]
Write `min_variance_weight(s1, s2, rho)` returning the weight w in the first asset that minimises the variance of w X₁ + (1 − w) X₂, and `portfolio_sd(w, s1, s2, rho)` returning the standard deviation of that mix.
```python starter
def min_variance_weight(s1, s2, rho):
    return s2 / (s1 + s2)
def portfolio_sd(w, s1, s2, rho):
    return w * s1 + (1 - w) * s2
```
```python solution
def min_variance_weight(s1, s2, rho):
    return (s2 ** 2 - rho * s1 * s2) / (s1 ** 2 + s2 ** 2 - 2 * rho * s1 * s2)
def portfolio_sd(w, s1, s2, rho):
    return math.sqrt(w ** 2 * s1 ** 2 + (1 - w) ** 2 * s2 ** 2 + 2 * w * (1 - w) * rho * s1 * s2)
```
```python test
assert abs(min_variance_weight(0.18, 0.06, 0.2) - w_formula) < 1e-12, "Stocks and bonds."
assert abs(min_variance_weight(0.1, 0.1, 0.3) - 0.5) < 1e-12, "Equal risks: half and half."
assert abs(portfolio_sd(0.5, 0.1, 0.1, -1.0)) < 1e-12, "Perfectly negatively correlated equal risks cancel."
assert abs(portfolio_sd(0.3, 0.18, 0.06, 0.2) - math.sqrt(np.array([0.3, 0.7]) @ S @ np.array([0.3, 0.7]))) < 1e-12, "Matches w^T Sigma w."
"SUCCESS: You found the least risky mix."
```
Hint: The variance of the mix is w²σ₁² + (1 − w)²σ₂² + 2w(1 − w)ρσ₁σ₂; the formula for w* comes from setting its derivative to zero.
:::

## 5. The distribution of a sum: convolution

If X and Y are independent, what is the distribution of X + Y? For discrete values, P(X + Y = s) = Σₓ P(X = x)P(Y = s − x): every way of splitting s, weighted by its probability. For continuous densities the sum becomes an integral, f_{X+Y}(s) = ∫ f_X(x) f_Y(s − x) dx, the **convolution** of the two densities. It is the same operation used for [dice totals](#/notebook-lab?lesson=math-counting-and-probability) with generating functions.

The sum of two independent uniforms on [0, 1] has a triangular density, peaking at 1. Add a third and the density becomes a smooth piecewise quadratic, already looking like a bell; with more terms the bell becomes normal, the theme of the [central limit theorem](#/notebook-lab?lesson=math-central-limit-theorem). Numerically, a convolution of densities sampled on a grid is `np.convolve` times the grid spacing.

::: math
\[ f_{X+Y}(s) = \int_{-\infty}^\infty f_X(x)\,f_Y(s - x)\,dx \]
In code: convolve the uniform density with itself on a grid to get the densities of sums of 2, 3 and 4 uniforms; compare their peaks with the exact values and with a normal of the same mean and variance, and check the density of 2 against a histogram of simulated sums.
:::

Predict before running: how high is the peak of the density of the sum of two independent uniforms on [0, 1]?

```python type
dx = 0.001
grid = np.arange(0, 1, dx) + dx / 2
u = np.ones_like(grid)
dens = u.copy()
for k in (2, 3, 4):
    dens = np.convolve(dens, u) * dx
    s = (np.arange(len(dens)) + 1) * dx
    normal_peak = stats.norm.pdf(k / 2, k / 2, math.sqrt(k / 12))
    print(f"sum of {k} uniforms: peak {dens.max():.4f} at s = {s[dens.argmax()]:.2f}; total area {dens.sum() * dx:.4f}; normal approximation peak {normal_peak:.4f}")
    if k == 2:
        sums = rng.random((400_000, 2)).sum(axis=1)
        h, edges = np.histogram(sums, bins=20, range=(0, 2), density=True)
        mids = (edges[:-1] + edges[1:]) / 2
        print(f"   histogram vs triangle: largest gap {np.max(np.abs(h - (1 - np.abs(mids - 1)))):.4f}")
print(f"exact peaks: 2 -> 1, 3 -> 3/4 = 0.75, 4 -> 2/3 = {2 / 3:.4f}")
```

```output
sum of 2 uniforms: peak 1.0000 at s = 1.00; total area 1.0000; normal approximation peak 0.9772
   histogram vs triangle: largest gap 0.0078
sum of 3 uniforms: peak 0.7500 at s = 1.50; total area 1.0000; normal approximation peak 0.7979
sum of 4 uniforms: peak 0.6667 at s = 2.00; total area 1.0000; normal approximation peak 0.6910
exact peaks: 2 -> 1, 3 -> 3/4 = 0.75, 4 -> 2/3 = 0.6667
```

The density of the sum of two uniforms is the triangle 1 − |s − 1|, peaking at height 1 at s = 1, and the simulated histogram matches it closely. For three uniforms the peak is 0.75 at 1.5 and for four 0.667 at 2, matching the exact values, and each density still has total area 1. The normal approximation's peak is 0.977, 0.798 and 0.691: already within a few percent by four terms. Repeated convolution flattens any shape towards the bell curve.

## Reference: joint distributions and covariance

- Joint pmf p(x, y); marginals by summing rows or columns; conditionals p(y | x) = p(x, y)/p_X(x); independence ⇔ table factorises.
- Cov(X, Y) = E[XY] − μ_Xμ_Y, ρ = Cov/(σ_Xσ_Y) ∈ [−1, 1]; zero correlation does not imply independence.
- Bivariate normal via Cholesky Σ = LLᵀ; E[Y | X = x] = μ_Y + ρ(σ_Y/σ_X)(x − μ_X): regression to the mean.
- Var(wᵀX) = wᵀΣw; two-asset minimum-variance weight w* = (σ₂² − ρσ₁σ₂)/(σ₁² + σ₂² − 2ρσ₁σ₂).
- Sum of independent variables: convolution of pmfs or densities (np.convolve × dx).

As a transfer task, the daily demand for two products sold in the same shop has standard deviations 40 and 25 units and correlation 0.6. Find the standard deviation of total demand, and compare it with the value if the products were independent. Then simulate 10,000 days of correlated normal demand with the Cholesky method and estimate how much stock of both products together is needed to meet total demand on 95% of days. The next lesson proves that averages settle down: the law of large numbers.
