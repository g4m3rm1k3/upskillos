# The Kalman filter

The observer of the previous lesson corrected a model with measurements, using a gain chosen by placing poles. That left the real question unanswered: how much should the estimate trust the model, and how much the sensor? A sensor with 2 m of noise deserves less trust than one with 2 cm; a model of a car on an icy road deserves less trust than a model of a satellite in orbit. In 1960 Rudolf Kálmán answered it. Treat both the model's errors and the sensor's errors as random with known variances, keep track of how uncertain the estimate is, and at each step choose the gain that makes the new estimate's variance as small as possible. The result, the **Kalman filter**, guided the Apollo spacecraft to the Moon and now runs in every phone's motion sensors, every GPS receiver and every drone.

This lesson starts from combining two noisy measurements and shows that the best weighting is by inverse variance; builds the predict–update cycle for tracking a moving object; tunes the filter's noise settings and finds its steady-state gain; fuses a drifting gyroscope with a noisy accelerometer, as the noise lesson promised; and makes the filter robust to missing measurements and outliers.

Prerequisites: [controllability and observability](#/notebook-lab?lesson=math-controllability-and-observability), [noise and power spectra](#/notebook-lab?lesson=math-noise-and-power-spectra), [variance](#/notebook-lab?lesson=math-variance), [joint distributions](#/notebook-lab?lesson=math-joint-distributions) and [state-space models](#/notebook-lab?lesson=math-state-space). Run the demos in order: the first one imports the libraries the rest use.

## 1. Combining two measurements

Two instruments measure the same length: one reads m₁ with variance v₁, the other m₂ with variance v₂, and their errors are independent. Any weighted average w m₁ + (1 − w)m₂ is unbiased, and its variance is w²v₁ + (1 − w)²v₂. Setting the derivative to zero gives w = v₂/(v₁ + v₂): each measurement is weighted by the other's variance, so the more precise one gets more weight. The combined variance is v₁v₂/(v₁ + v₂), smaller than either: 1/v = 1/v₁ + 1/v₂, so precisions add. Written as an update of a current estimate m₁ by a new measurement m₂, this is m₁ + K(m₂ − m₁) with **gain** K = v₁/(v₁ + v₂), and the variance shrinks to (1 − K)v₁. That is a one-step Kalman filter. Applied repeatedly to measurements of a constant, it reproduces the running mean, with gain 1/k at the k-th measurement.

::: math
\[ \hat m = m_1 + K(m_2 - m_1), \quad K = \frac{v_1}{v_1 + v_2}, \quad v = (1 - K)v_1 = \frac{v_1v_2}{v_1 + v_2}, \qquad \frac{1}{v} = \frac{1}{v_1} + \frac{1}{v_2} \]
In code: combine a ruler (σ = 2 mm) and a caliper (σ = 0.5 mm) over 100,000 simulated trials and compare the variance of the optimal weighting with other weightings; then run the update recursively on 50 measurements of a constant and compare it with the running mean.
:::

Predict before running: is the plain average of the ruler and the caliper better or worse than the caliper alone?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import linalg, stats

rng = np.random.default_rng(42)
true_len, s1, s2 = 100.0, 2.0, 0.5
m1 = true_len + s1 * rng.normal(size=100_000)
m2 = true_len + s2 * rng.normal(size=100_000)
w_opt = s2**2 / (s1**2 + s2**2)
rows = []
for name, w in [("ruler only", 1.0), ("caliper only", 0.0), ("plain average", 0.5), ("optimal w = v2/(v1+v2)", w_opt)]:
    est = w * m1 + (1 - w) * m2
    rows.append({"weighting": name, "weight on ruler": round(w, 4), "measured variance": round(est.var(), 4),
                 "formula w^2 v1 + (1-w)^2 v2": round(w**2 * s1**2 + (1 - w)**2 * s2**2, 4)})
print(pd.DataFrame(rows).to_string(index=False))
print(f"optimal variance v1 v2 / (v1 + v2) = {s1**2 * s2**2 / (s1**2 + s2**2):.4f}\n")

z = 5.0 + 1.0 * rng.normal(size=50)
x, P = z[0], 1.0                       # start from the first measurement, with its variance
gains = [1.0]
for k in range(1, 50):
    K = P / (P + 1.0)
    x, P = x + K * (z[k] - x), (1 - K) * P
    gains.append(K)
print(f"recursive estimate after 50: {x:.6f}, running mean: {z.mean():.6f}, variance {P:.5f} (1/50 = {1/50:.5f})")
print("gains at steps 1..5:", np.round(gains[:5], 4), " = 1/k")
```

```output
             weighting  weight on ruler  measured variance  formula w^2 v1 + (1-w)^2 v2
            ruler only           1.0000             4.0297                       4.0000
          caliper only           0.0000             0.2509                       0.2500
         plain average           0.5000             1.0697                       1.0625
optimal w = v2/(v1+v2)           0.0588             0.2361                       0.2353
optimal variance v1 v2 / (v1 + v2) = 0.2353

recursive estimate after 50: 4.962198, running mean: 4.962198, variance 0.02000 (1/50 = 0.02000)
gains at steps 1..5: [1.     0.5    0.3333 0.25   0.2   ]  = 1/k
```

The simulated variances match the formula for every weighting. The plain average is worse than the caliper alone, 1.06 against 0.25, because it gives the noisy ruler far too much weight: averaging only helps when the weights reflect the precisions. The optimal weighting puts about 6% of the weight on the ruler and reaches a variance of 0.235, a little better than the caliper alone. Adding a worse instrument never hurts when it is weighted correctly. The recursive update of a constant gives exactly the running mean, with gains 1, 1/2, 1/3, …, and a variance that falls as 1/k. The Kalman filter generalises this from a constant to a state that moves, and from a single number to a vector with a covariance matrix.

::: challenge Fusing two estimates [easy]
Write `fuse(m1, v1, m2, v2)` returning the pair (mean, variance) of the optimal combination of two independent unbiased estimates with variances v1 and v2.
```python starter
def fuse(m1, v1, m2, v2):
    return (m1 + m2) / 2, (v1 + v2) / 4
```
```python solution
def fuse(m1, v1, m2, v2):
    K = v1 / (v1 + v2)
    return m1 + K * (m2 - m1), (1 - K) * v1
```
```python test
_m, _v = fuse(10.0, 4.0, 12.0, 4.0)
assert abs(_m - 11.0) < 1e-12 and abs(_v - 2.0) < 1e-12, "Equal variances: plain average, half the variance."
_m, _v = fuse(0.0, 1.0, 10.0, 9.0)
assert abs(_m - 1.0) < 1e-12 and abs(_v - 0.9) < 1e-12, "Weights 0.9 and 0.1; variance 9/10."
"SUCCESS: You fused two estimates optimally."
```
Hint: the gain is K = v1/(v1 + v2), the new mean m1 + K(m2 − m1), and the new variance (1 − K)v1.
:::

## 2. Predict and update: tracking

Now the quantity moves. A vehicle on a straight road has state x = (position, velocity), and between samples dt apart it follows x_{k+1} = Fx_k + w_k with F = [[1, dt], [0, 1]], where the **process noise** w, with covariance Q, models the unknown accelerations. A sensor measures position, z_k = Hx_k + v_k with H = [1, 0] and **measurement noise** variance R. The filter keeps an estimate x̂ and its covariance P, and alternates two steps. **Predict**: x̂ ← Fx̂ and P ← FPFᵀ + Q, so the uncertainty grows. **Update**: compare the measurement with the prediction, the **innovation** y = z − Hx̂, whose variance is S = HPHᵀ + R; set the gain K = PHᵀS⁻¹; then x̂ ← x̂ + Ky and P ← (I − KH)P, so the uncertainty shrinks. The gain is the matrix version of section 1's v₁/(v₁ + v₂). A filter whose noise model is right is **consistent**: its innovations, divided by their predicted standard deviation, should have variance 1.

::: math
\[ \text{predict: } \hat x \leftarrow F\hat x,\; P \leftarrow FPF^{\mathsf T} + Q; \qquad \text{update: } y = z - H\hat x,\; S = HPH^{\mathsf T} + R,\; K = PH^{\mathsf T}S^{-1},\; \hat x \leftarrow \hat x + Ky,\; P \leftarrow (I - KH)P \]
In code: simulate a vehicle with random accelerations of standard deviation 0.5 m/s², sampled every 0.1 s for 60 s, and measured with 2 m of noise; run the Kalman filter; compare its position and velocity errors with the raw measurements, a 10-sample moving average and differenced measurements; and check that the normalised innovations have variance near 1.
:::

Predict before running: the filter never sees the velocity. How accurate will its velocity estimate be compared with differencing successive positions?

```python type
dt, N, sig_a, sig_z = 0.1, 600, 0.5, 2.0
F = np.array([[1.0, dt], [0.0, 1.0]])
G = np.array([[dt**2 / 2], [dt]])
Q = sig_a**2 * (G @ G.T)
H = np.array([[1.0, 0.0]])
R = np.array([[sig_z**2]])

def simulate_track(seed, N=N):
    r = np.random.default_rng(seed)
    X = np.zeros((N, 2)); X[0] = [0.0, 10.0]
    for k in range(1, N):
        X[k] = F @ X[k - 1] + G[:, 0] * sig_a * r.normal()
    return X, X[:, 0] + sig_z * r.normal(size=N)

def kalman(Z, F, H, Q, R, x0, P0, gate=None):
    x, P = np.array(x0, float), np.array(P0, float)
    xs, Ps, nis = [], [], []
    for z in Z:
        x, P = F @ x, F @ P @ F.T + Q                       # predict
        if z is not None and not (isinstance(z, float) and math.isnan(z)):
            y = np.atleast_1d(z) - H @ x                    # innovation
            S = H @ P @ H.T + R
            d2 = float(y @ np.linalg.solve(S, y))
            if gate is None or d2 < gate:
                K = P @ H.T @ np.linalg.inv(S)
                x, P = x + K @ y, (np.eye(len(x)) - K @ H) @ P
            nis.append(d2)
        xs.append(x.copy()); Ps.append(P.copy())
    return np.array(xs), np.array(Ps), np.array(nis)

X, Z = simulate_track(1)
xs, Ps, nis = kalman(Z, F, H, Q, R, [Z[0], 0.0], np.diag([sig_z**2, 100.0]))
skip = 50                                                    # ignore the start-up transient
ma = np.convolve(Z, np.ones(10) / 10, mode="full")[:N]
rms = lambda e: float(np.sqrt(np.mean(e[skip:]**2)))
print(pd.DataFrame([
    {"estimate": "raw measurement", "position RMS (m)": round(rms(Z - X[:, 0]), 3), "velocity RMS (m/s)": round(rms(np.gradient(Z, dt) - X[:, 1]), 2)},
    {"estimate": "10-sample moving average", "position RMS (m)": round(rms(ma - X[:, 0]), 3), "velocity RMS (m/s)": "n/a"},
    {"estimate": "Kalman filter", "position RMS (m)": round(rms(xs[:, 0] - X[:, 0]), 3), "velocity RMS (m/s)": round(rms(xs[:, 1] - X[:, 1]), 2)},
]).to_string(index=False))
print(f"\nfilter's own predicted position std (steady): {math.sqrt(Ps[-1][0, 0]):.3f} m, velocity std {math.sqrt(Ps[-1][1, 1]):.3f} m/s")
print(f"mean normalised innovation squared: {nis[skip:].mean():.3f} (1 if the noise model is right)")
fig, ax = plt.subplots(figsize=(7, 3))
ax.plot(np.arange(N) * dt, Z - X[:, 0], ".", ms=2, label="measurement error")
ax.plot(np.arange(N) * dt, xs[:, 0] - X[:, 0], label="Kalman error")
ax.fill_between(np.arange(N) * dt, -2 * np.sqrt(Ps[:, 0, 0]), 2 * np.sqrt(Ps[:, 0, 0]), alpha=0.2, label="filter's 2-sigma band")
ax.set_ylim(-7, 7); ax.set_xlabel("t (s)"); ax.legend(fontsize=8); plt.show()
```

```output
                estimate  position RMS (m) velocity RMS (m/s)
         raw measurement             2.071              14.17
10-sample moving average             4.249                n/a
           Kalman filter             0.572               0.27

filter's own predicted position std (steady): 0.523 m, velocity std 0.264 m/s
mean normalised innovation squared: 1.070 (1 if the noise model is right)
```

The Kalman filter cuts the position error from the raw 2.07 m to 0.57 m. The moving average does worse than no filtering at all, 4.25 m: it averages the last second of positions, so at 10 m/s it lags about 4.5 m behind the vehicle, because it knows nothing about velocity. The velocity estimate shows the model doing its work. Differencing noisy positions gives a velocity error of about 14 m/s, since 2 m of noise divided by a fraction of a second is enormous. The filter, which never measures velocity, estimates it to 0.27 m/s, because the model links position and velocity, so a velocity is inferred from the trend of many positions. The filter's own predicted standard deviations, 0.52 m and 0.26 m/s, agree with the errors it actually makes, the plot shows its errors staying mostly inside its 2σ band, and the normalised innovations have a mean square of 1.07, close to 1. That consistency check is what tells an engineer, without knowing the truth, that the noise model is right.

## 3. Tuning Q and R, and the steady state

The filter is only as good as its noise model. R usually comes from the sensor's datasheet or from measurements of a stationary target. Q is harder, because it describes everything the model leaves out. Set Q too small and the filter trusts its model too much: it smooths beautifully but lags behind real manoeuvres and becomes overconfident. Set Q too large and it trusts each measurement too much and passes the noise through. For a system whose matrices do not change, P and the gain K converge to constants. The steady-state covariance solves the **discrete algebraic Riccati equation**, the fixed point of predict then update, and a filter with that constant gain is just a fixed linear observer whose gain has been chosen from the noise levels, the answer to the previous lesson's question.

::: math
\[ P = F\left(P - PH^{\mathsf T}(HPH^{\mathsf T} + R)^{-1}HP\right)F^{\mathsf T} + Q, \qquad K_\infty = PH^{\mathsf T}(HPH^{\mathsf T} + R)^{-1} \]
In code: rerun the tracking filter on 20 simulated runs with Q scaled by 0.01 to 100 and report the true position error, the filter's claimed error and the mean normalised innovation squared; then compute the steady-state gain with scipy.linalg.solve_discrete_are and compare it with the gain the filter reaches after 600 steps.
:::

Predict before running: with Q a hundred times too small, will the filter claim to be more accurate or less accurate than it really is?

```python type
rows = []
for scale in (0.01, 0.1, 1.0, 10.0, 100.0):
    errs, claimed, nis_all = [], [], []
    for seed in range(20):
        X, Z = simulate_track(100 + seed)
        xs, Ps, nis = kalman(Z, F, H, scale * Q, R, [Z[0], 0.0], np.diag([sig_z**2, 100.0]))
        errs.append(xs[skip:, 0] - X[skip:, 0]); claimed.append(np.sqrt(Ps[skip:, 0, 0])); nis_all.append(nis[skip:])
    rows.append({"Q scale": scale, "true position RMS (m)": round(float(np.sqrt(np.mean(np.concatenate(errs)**2))), 3),
                 "filter's claimed std (m)": round(float(np.mean(np.concatenate(claimed))), 3),
                 "mean NIS": round(float(np.mean(np.concatenate(nis_all))), 2)})
print(pd.DataFrame(rows).to_string(index=False))

P_pred = linalg.solve_discrete_are(F.T, H.T, Q, R)
K_inf = P_pred @ H.T @ np.linalg.inv(H @ P_pred @ H.T + R)
X, Z = simulate_track(1)
x, P = np.array([Z[0], 0.0]), np.diag([sig_z**2, 100.0])
for z in Z:
    P = F @ P @ F.T + Q
    K = P @ H.T @ np.linalg.inv(H @ P @ H.T + R)
    P = (np.eye(2) - K @ H) @ P
print(f"\nsteady-state gain from the Riccati equation: {np.round(K_inf.ravel(), 5)}")
print(f"gain after 600 filter steps:               {np.round(K.ravel(), 5)}")
print("observer poles of the steady filter, eig(F - F K H):", np.round(np.linalg.eigvals(F - F @ K_inf @ H), 4))
```

```output
 Q scale  true position RMS (m)  filter's claimed std (m)  mean NIS
    0.01                  1.191                     0.321      1.33
    0.10                  0.616                     0.403      1.05
    1.00                  0.497                     0.524      0.99
   10.00                  0.600                     0.687      0.96
  100.00                  0.784                     0.895      0.94

steady-state gain from the Riccati equation: [0.06827 0.02413]
gain after 600 filter steps:               [0.06827 0.02413]
observer poles of the steady filter, eig(F - F K H): [0.9647+0.0341j 0.9647-0.0341j]
```

The correct Q gives the smallest true error, and only there does the filter's claimed accuracy match its real accuracy, with a mean normalised innovation squared near 1. With Q too small, the filter claims to be far more accurate than it is: it believes its smooth model, so its true error is larger than with the right Q while its claimed standard deviation is smaller, and its innovations are larger than it expects, which shows as a mean NIS of 1.33 instead of 1. At Q × 0.01 its true error, 1.19 m, is almost four times what it claims. With Q too large, the filter is honest about being noisy, but it follows each measurement too closely and its error grows, to 0.78 m at Q × 100, while its NIS falls slightly below 1. The innovation statistic is therefore the practical tuning tool: adjust Q until it comes out near 1 on real data. The gain reaches the Riccati solution to five digits within 600 steps, and the steady filter is a fixed observer whose poles, inside the unit circle, set how quickly old measurements are forgotten.

::: challenge The measurement update [medium]
Write `kalman_update(x, P, z, H, R)` returning the pair (x_new, P_new) after one measurement update: innovation y = z − Hx, S = HPHᵀ + R, K = PHᵀS⁻¹, x_new = x + Ky and P_new = (I − KH)P. All arguments are NumPy arrays; z is a vector of length p.
```python starter
def kalman_update(x, P, z, H, R):
    K = P @ H.T @ np.linalg.inv(R)
    return x + K @ (z - H @ x), P
```
```python solution
def kalman_update(x, P, z, H, R):
    y = z - H @ x
    S = H @ P @ H.T + R
    K = P @ H.T @ np.linalg.inv(S)
    return x + K @ y, (np.eye(len(x)) - K @ H) @ P
```
```python test
_x, _P = kalman_update(np.array([0.0]), np.array([[4.0]]), np.array([10.0]), np.array([[1.0]]), np.array([[1.0]]))
assert abs(_x[0] - 8.0) < 1e-12 and abs(_P[0, 0] - 0.8) < 1e-12, "Scalar case: gain 4/5, variance 4/5."
_x2, _P2 = kalman_update(np.array([1.0, 2.0]), np.diag([2.0, 3.0]), np.array([4.0]), np.array([[1.0, 0.0]]), np.array([[1.0]]))
assert np.allclose(_x2, [3.0, 2.0]) and np.allclose(_P2, np.diag([2 / 3, 3.0])), "An uncorrelated unmeasured state is untouched."
"SUCCESS: You wrote the Kalman measurement update."
```
Hint: the gain divides by S, the innovation's variance, which includes both the prediction's uncertainty HPHᵀ and the sensor's R.
:::

## 4. Sensor fusion: gyroscope and accelerometer

A phone or drone estimates its tilt from two cheap sensors with opposite faults. The gyroscope measures the rate of rotation, smoothly and with little noise, but with a slowly wandering **bias**: integrated, its small errors grow into a drift without limit, as the Allan deviation of the noise lesson showed. The accelerometer measures the direction of gravity, so it gives the tilt angle directly with no drift, but every vibration and acceleration of the device adds large noise. The Kalman filter uses the gyroscope as the model's input and the accelerometer as the measurement, and it adds the gyroscope's bias to the state so that it can be estimated and removed. A simpler alternative, the **complementary filter**, blends the integrated gyroscope (through a high-pass filter) with the accelerometer (through a low-pass filter) using a fixed weight.

::: math
\[ \begin{pmatrix} \theta \\ b \end{pmatrix}_{k+1} = \begin{pmatrix} 1 & -dt \\ 0 & 1 \end{pmatrix}\begin{pmatrix} \theta \\ b \end{pmatrix}_k + \begin{pmatrix} dt \\ 0 \end{pmatrix}\omega_{\text{gyro},k} + w_k, \qquad z_k = \theta_{\text{accel},k} = \theta_k + v_k \]
In code: simulate two minutes of tilting at 100 samples per second with a gyroscope of 0.5°/s noise and a bias that starts at 2°/s and wanders, and an accelerometer with 3° of noise; compare four estimates of the angle: integrated gyroscope, accelerometer alone, a complementary filter with weight 0.98, and a Kalman filter that also estimates the bias.
:::

Predict before running: the complementary filter is a fixed blend. Can it remove a constant gyroscope bias of 2°/s completely?

```python type
r4 = np.random.default_rng(5)
dt4, T4 = 0.01, 120.0
n4 = int(T4 / dt4); t4 = np.arange(n4) * dt4
theta = 20 * np.sin(0.2 * t4) + 10 * np.sin(0.7 * t4)                  # true tilt (deg)
omega = np.gradient(theta, dt4)                                         # true rate (deg/s)
bias = 2.0 + np.cumsum(0.003 * r4.normal(size=n4))                      # wandering gyro bias
gyro = omega + bias + 0.5 * r4.normal(size=n4)
accel = theta + 3.0 * r4.normal(size=n4)

gyro_only = theta[0] + np.cumsum(gyro) * dt4
comp = np.zeros(n4); comp[0] = accel[0]
for k in range(1, n4):
    comp[k] = 0.98 * (comp[k - 1] + gyro[k] * dt4) + 0.02 * accel[k]

F4 = np.array([[1.0, -dt4], [0.0, 1.0]]); B4 = np.array([dt4, 0.0]); H4 = np.array([[1.0, 0.0]])
Q4 = np.diag([(0.5 * dt4)**2, 0.003**2]); R4 = np.array([[9.0]])
x, P = np.array([accel[0], 0.0]), np.diag([9.0, 4.0])
kf = np.zeros((n4, 2)); kf_std = np.zeros(n4)
for k in range(n4):
    x = F4 @ x + B4 * gyro[k]; P = F4 @ P @ F4.T + Q4
    S = P[0, 0] + R4[0, 0]; K = P[:, 0] / S
    x = x + K * (accel[k] - x[0]); P = P - np.outer(K, P[0, :])
    kf[k] = x; kf_std[k] = math.sqrt(P[0, 0])
late = t4 > 20
rms4 = lambda e: round(float(np.sqrt(np.mean(e[late]**2))), 3)
print(pd.DataFrame([
    {"estimate": "integrated gyroscope", "angle RMS error (deg)": rms4(gyro_only - theta), "error at 120 s": round(float(gyro_only[-1] - theta[-1]), 2)},
    {"estimate": "accelerometer alone", "angle RMS error (deg)": rms4(accel - theta), "error at 120 s": round(float(accel[-1] - theta[-1]), 2)},
    {"estimate": "complementary filter 0.98", "angle RMS error (deg)": rms4(comp - theta), "error at 120 s": round(float(comp[-1] - theta[-1]), 2)},
    {"estimate": "Kalman with bias state", "angle RMS error (deg)": rms4(kf[:, 0] - theta), "error at 120 s": round(float(kf[-1, 0] - theta[-1]), 2)},
]).to_string(index=False))
print(f"\ncomplementary filter's steady offset from a bias b: 0.98 b dt / 0.02 = {0.98 * 2.0 * dt4 / 0.02:.2f} deg for b = 2 deg/s")
print(f"Kalman bias estimate at 120 s: {kf[-1, 1]:.3f} deg/s, true bias {bias[-1]:.3f} deg/s; claimed angle std {kf_std[-1]:.3f} deg")
```

```output
                 estimate  angle RMS error (deg)  error at 120 s
     integrated gyroscope                174.542          285.77
      accelerometer alone                  2.973           -2.67
complementary filter 0.98                  1.258            0.99
   Kalman with bias state                  0.224           -0.13

complementary filter's steady offset from a bias b: 0.98 b dt / 0.02 = 0.98 deg for b = 2 deg/s
Kalman bias estimate at 120 s: 2.622 deg/s, true bias 2.569 deg/s; claimed angle std 0.207 deg
```

The integrated gyroscope drifts without limit: by the end its angle is off by hundreds of degrees, because the 2°/s bias is integrated for two minutes. The accelerometer has no drift but 3° of noise. The complementary filter combines them into a far better estimate, but it cannot remove the bias. A constant bias b produces a steady offset of about 0.98·b·dt/0.02, close to 1° here, because the accelerometer's small weight must keep pulling against the integrated bias. The Kalman filter treats the bias as a state, learns it from the persistent disagreement between the two sensors, and subtracts it: its bias estimate ends close to the true wandering value, and its angle error is the smallest of the four. This is the pattern of nearly every navigation system: a fast, precise but drifting sensor, corrected slowly by a slow, noisy but absolute one, with the filter estimating the drift.

## 5. Missing data and outliers

Real sensors drop out: GPS disappears in a tunnel, a radar loses its target behind a hill. The Kalman filter handles this naturally: with no measurement it simply skips the update, keeps predicting, and lets P grow, so it knows its estimate is getting worse and will trust the next measurement more. Real sensors also produce outliers, readings wildly wrong because of a reflection or a glitch. A single outlier drags the estimate far off, because the filter assumes Gaussian noise. The standard defence is **gating**: the normalised innovation squared d² = yᵀS⁻¹y has a chi-squared distribution when everything is working, so a measurement with d² beyond, say, the 99.9th percentile is rejected as impossible.

::: math
\[ \text{no measurement: predict only, } P \text{ grows}; \qquad d^2 = y^{\mathsf T}S^{-1}y \sim \chi^2_p, \quad \text{reject if } d^2 > \chi^2_{p}(0.999) \]
In code: rerun the tracking problem with the sensor silent from 20 s to 30 s and with 3% of measurements replaced by readings 30 m off; compare a plain filter with a gated filter (threshold χ²₁(0.999) ≈ 10.8), and show how the filter's claimed position uncertainty grows during the gap.
:::

Predict before running: during the ten-second gap, the vehicle keeps moving with random accelerations. Roughly how large will the filter's position uncertainty become by the end of the gap?

```python type
X, Z = simulate_track(7)
r5 = np.random.default_rng(8)
Zc = Z.astype(float).copy()
outlier = r5.random(N) < 0.03
Zc[outlier] += 30.0 * np.sign(r5.normal(size=outlier.sum()))
gap = (np.arange(N) * dt >= 20) & (np.arange(N) * dt < 30)
Zc[gap] = np.nan
threshold = stats.chi2.ppf(0.999, df=1)
rows = []
for name, gate in (("plain", None), ("gated", threshold)):
    xs, Ps, _ = kalman(list(Zc), F, H, Q, R, [Zc[0], 0.0], np.diag([sig_z**2, 100.0]), gate=gate)
    err = xs[:, 0] - X[:, 0]
    ok = ~gap & (np.arange(N) >= skip)
    rows.append({"filter": name, "RMS error outside gap (m)": round(float(np.sqrt(np.mean(err[ok]**2))), 3),
                 "worst error outside gap (m)": round(float(np.abs(err[ok]).max()), 2),
                 "error at end of gap (m)": round(float(err[gap][-1]), 2), "claimed std at end of gap (m)": round(float(np.sqrt(Ps[gap][-1][0, 0])), 2)})
print(f"{outlier.sum()} outliers; gate threshold {threshold:.2f}")
print(pd.DataFrame(rows).to_string(index=False))
xs, Ps, _ = kalman(list(Zc), F, H, Q, R, [Zc[0], 0.0], np.diag([sig_z**2, 100.0]), gate=threshold)
for tq in (19.9, 22, 25, 29.9, 30.5, 32):
    k = int(round(tq / dt))
    print(f"t = {tq:5.1f} s: claimed position std {math.sqrt(Ps[k][0, 0]):6.2f} m, actual error {xs[k, 0] - X[k, 0]:+7.2f} m")
```

```output
14 outliers; gate threshold 10.83
filter  RMS error outside gap (m)  worst error outside gap (m)  error at end of gap (m)  claimed std at end of gap (m)
 plain                      1.079                         2.96                    -6.69                           4.18
 gated                      0.587                         2.25                     1.32                           4.23
t =  19.9 s: claimed position std   0.54 m, actual error   -0.43 m
t =  22.0 s: claimed position std   1.06 m, actual error   -1.14 m
t =  25.0 s: claimed position std   2.08 m, actual error   -0.89 m
t =  29.9 s: claimed position std   4.23 m, actual error   +1.32 m
t =  30.5 s: claimed position std   0.83 m, actual error   +1.72 m
t =  32.0 s: claimed position std   0.55 m, actual error   +0.49 m
```

The plain filter is dragged by every outlier: with a gain of about 0.07, each 30 m reading pulls the estimate about 2 m off, and the 14 outliers nearly double its RMS error, to 1.08 m. The gated filter recognises the outliers as impossible under its own noise model and ignores them, and its error, 0.59 m, is close to the clean-data performance of section 2. During the gap both filters predict blind. The claimed uncertainty grows steadily, from 0.54 m to 4.2 m, because random accelerations integrated twice over ten seconds can move the vehicle a long way, and the gated filter's actual error stays within the claimed range. The plain filter ends the gap 6.7 m off, because an outlier just before the gap had already pushed it the wrong way. As soon as measurements return, the large P makes the gain large, the filter trusts them, and within a second its uncertainty is back to normal. A gate must be used with care, though: after a long gap the innovations are legitimately large, and a gate set without regard to P could reject the very measurements needed to recover. Here d² already divides by S, which includes the grown P, so the gate widens automatically.

## Reference: the Kalman filter

- Two estimates: K = v₁/(v₁ + v₂), v = v₁v₂/(v₁ + v₂); precisions add; recursion on a constant gives the running mean.
- Predict: x̂ ← Fx̂ + Bu, P ← FPFᵀ + Q. Update: y = z − Hx̂, S = HPHᵀ + R, K = PHᵀS⁻¹, x̂ ← x̂ + Ky, P ← (I − KH)P.
- Consistency: normalised innovation squared averages to the measurement dimension; Q too small → overconfident and lagging, too large → noisy.
- Steady state: P solves the discrete algebraic Riccati equation (scipy.linalg.solve_discrete_are); the constant gain is an optimal observer.
- Fusion: put drifting biases in the state; dropouts mean predict only; gate outliers with d² against a chi-squared percentile.

As a transfer task, extend the tracking filter to two dimensions with a GPS that measures (x, y) with 3 m of noise once a second and a wheel-speed sensor that measures speed with 0.2 m/s of noise ten times a second; build F, H and Q for the state (x, y, vx, vy), handle the two sensors' different rates by updating with whichever has arrived, and check the filter's consistency with the normalised innovations. The next lesson begins a new chapter, on logic and propositions.
