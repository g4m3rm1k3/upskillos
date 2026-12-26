# Controllability and observability

The previous lesson balanced a pendulum by placing the poles of A − BK wherever it liked, and it used every state: the cart's position and velocity, the angle and its rate. Two questions were left open. Can the input always move every state, or are there combinations of states that no input can touch? And if only some states are measured, a cart position from an encoder and perhaps an angle, can the rest be worked out? The first property is **controllability**, the second **observability**. Both have simple matrix tests, both come in degrees as well as yes-or-no, and together they explain when a controller built from a model and a few sensors can work at all.

This lesson tests controllability with the rank of a matrix built from A and B, and finds the states that cannot be touched; measures how hard nearly uncontrollable states are to reach, using the energy needed to get there; tests observability, finding which sensors let the cart–pendulum's full state be worked out; builds an **observer** that estimates the unmeasured states from the measured ones; and closes the loop with estimated states, the **separation principle**.

Prerequisites: [state-space models](#/notebook-lab?lesson=math-state-space), [eigenvalues](#/notebook-lab?lesson=math-eigenvalues), [the singular value decomposition](#/notebook-lab?lesson=math-the-svd) and [condition numbers](#/notebook-lab?lesson=math-condition-numbers). Run the demos in order: the first one imports the libraries and defines the helpers the rest use.

## 1. Which states can the input reach?

From ẋ = Ax + Bu, the input first pushes the state in the directions of the columns of B. Those pushes are then carried along by the dynamics in the directions AB, and those in turn in A²B, and so on. By the Cayley–Hamilton theorem, Aⁿ is a combination of lower powers of A, so nothing new appears after Aⁿ⁻¹B. The system is controllable, meaning that some input can drive it from any state to any other in any time, exactly when the **controllability matrix** [B AB A²B … Aⁿ⁻¹B] has rank n. If the rank is lower, the directions orthogonal to its columns are combinations of states that the input can never change. The simplest example is two identical tanks fed by the same pump: whatever the pump does, it does equally to both, so the difference between their levels evolves on its own. Pole placement fails for such a system, because the poles of the untouched part cannot be moved.

::: math
\[ \mathcal C = \begin{pmatrix} B & AB & A^2B & \cdots & A^{n-1}B \end{pmatrix}, \qquad \text{controllable} \iff \operatorname{rank}\mathcal C = n \]
In code: test two tanks with leak rates a₁ and a₂ fed by one pump, for equal and for different rates; find the uncontrollable direction with scipy.linalg.null_space of 𝒞ᵀ; try to place the poles; and test the cart–pendulum.
:::

Predict before running: if the second tank leaks slightly faster than the first, is the system controllable?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import signal, linalg

def ctrb(A, B):
    return np.hstack([np.linalg.matrix_power(A, k) @ B for k in range(len(A))])

def obsv(A, C):
    return np.vstack([C @ np.linalg.matrix_power(A, k) for k in range(len(A))])

B_tanks = np.array([[1.0], [1.0]])
for a1, a2 in ((1.0, 1.0), (1.0, 1.1)):
    A_tanks = np.diag([-a1, -a2])
    Cm = ctrb(A_tanks, B_tanks)
    rank = np.linalg.matrix_rank(Cm)
    print(f"leak rates {a1}, {a2}: controllability matrix\n{Cm}\n  rank {rank}, singular values {np.round(np.linalg.svd(Cm, compute_uv=False), 4)}")
    if rank < 2:
        print("  untouchable direction:", np.round(linalg.null_space(Cm.T).ravel(), 4), "(the difference of the two levels)")
    try:
        K = signal.place_poles(A_tanks, B_tanks, [-2.0, -3.0]).gain_matrix
        print("  poles placed at", np.round(np.sort(np.linalg.eigvals(A_tanks - B_tanks @ K).real), 3), "with K =", np.round(K, 2))
    except Exception as err:
        print("  place_poles failed:", str(err).split(".")[0])

Mc, m, l, g = 1.0, 0.2, 0.5, 9.81
A = np.array([[0, 1, 0, 0], [0, 0, -m * g / Mc, 0], [0, 0, 0, 1], [0, 0, (Mc + m) * g / (Mc * l), 0]])
B = np.array([[0.0], [1 / Mc], [0.0], [-1 / (Mc * l)]])
print("\ncart-pendulum controllability rank:", np.linalg.matrix_rank(ctrb(A, B)), "of 4")
```

```output
leak rates 1.0, 1.0: controllability matrix
[[ 1. -1.]
 [ 1. -1.]]
  rank 1, singular values [2. 0.]
  untouchable direction: [-0.7071  0.7071] (the difference of the two levels)
  place_poles failed: Array must not contain infs or NaNs
leak rates 1.0, 1.1: controllability matrix
[[ 1.  -1. ]
 [ 1.  -1.1]]
  rank 2, singular values [2.0512 0.0488]
  poles placed at [-3. -2.] with K = [[ 20.  -17.1]]

cart-pendulum controllability rank: 4 of 4
```

With identical tanks, the controllability matrix has two equal columns and rank 1. The null space of its transpose is the direction (1, −1)/√2, the difference between the levels: whatever the pump does, the difference just decays at its own rate, and place_poles fails: its internal calculation breaks down, because one of the two poles cannot be moved by any gain. Make the second tank leak 10% faster and the rank becomes 2. The system is now controllable and the poles go exactly where they were asked, but look at the gains: 20 and −17.1, two large gains of opposite sign, to move the poles by only one or two units. The smaller singular value, 0.049, warns that the system is barely controllable, which the next section measures properly. The cart–pendulum is fully controllable from the single force on the cart, which is why one motor can balance the pendulum and bring the cart back to its starting point.

::: challenge The controllability matrix [easy]
Write `controllability_matrix(A, B)` returning the n × (n·m) matrix [B, AB, …, Aⁿ⁻¹B] for an n × n matrix A and an n × m matrix B.
```python starter
def controllability_matrix(A, B):
    A = np.asarray(A, dtype=float); B = np.asarray(B, dtype=float)
    return np.hstack([np.linalg.matrix_power(A, k) @ B for k in range(1, len(A) + 1)])
```
```python solution
def controllability_matrix(A, B):
    A = np.asarray(A, dtype=float); B = np.asarray(B, dtype=float)
    return np.hstack([np.linalg.matrix_power(A, k) @ B for k in range(len(A))])
```
```python test
_A = np.array([[0.0, 1.0], [-2.0, -3.0]]); _B = np.array([[0.0], [1.0]])
assert np.allclose(controllability_matrix(_A, _B), [[0, 1], [1, -3]]), "[B, AB] for a companion-form system."
assert controllability_matrix(np.eye(3), np.ones((3, 2))).shape == (3, 6), "Three blocks of two columns."
assert np.linalg.matrix_rank(controllability_matrix(np.diag([-1.0, -1.0]), np.array([[1.0], [1.0]]))) == 1, "Identical tanks are not controllable."
"SUCCESS: You built the controllability matrix."
```
Hint: the first block is B itself, which is A⁰B.
:::

## 2. How controllable? The energy to get there

The rank test says yes or no, but practice needs a number. Of all the inputs that drive the state from 0 to a target x_f in time T, the one with the smallest energy ∫u² dt can be found exactly. It uses the **controllability Gramian** W = ∫₀ᵀ e^{At}BBᵀe^{Aᵀt}dt, a symmetric matrix that is invertible exactly when the system is controllable. The minimum energy is x_fᵀW⁻¹x_f, and the input that achieves it is u(t) = Bᵀe^{Aᵀ(T−t)}W⁻¹x_f. Directions along eigenvectors of W with small eigenvalues are expensive to reach. Two pendulums of nearly the same frequency hanging from one moving support make a good example: pushing the support swings both the same way, and swinging them in opposite directions is only possible by exploiting their small difference in frequency, slowly and at great cost.

::: math
\[ W(T) = \int_0^T e^{At}BB^{\mathsf T}e^{A^{\mathsf T}t}\,dt, \qquad E_{\min} = x_f^{\mathsf T}W^{-1}x_f, \qquad u^*(t) = B^{\mathsf T}e^{A^{\mathsf T}(T-t)}W^{-1}x_f \]
In code: two undamped oscillators with frequencies 1 and 1 + ε share one input; compute the Gramian for T = 10 s by stepping e^{At} forward, find the energy and the largest input needed to reach opposite displacements (1, 0, −1, 0), check by simulation that the input really gets there, and see how the energy grows as ε shrinks.
:::

Predict before running: how does the energy change when ε is divided by 10?

```python type
def two_oscillators(eps):
    A2 = np.zeros((4, 4)); A2[0, 1] = A2[2, 3] = 1.0
    A2[1, 0], A2[3, 2] = -1.0, -(1 + eps) ** 2
    return A2, np.array([[0.0], [1.0], [0.0], [1.0]])

def gramian(A_, B_, T, n=2001):
    ts = np.linspace(0, T, n); step = linalg.expm(A_ * (ts[1] - ts[0]))
    E, terms = np.eye(len(A_)), []
    for _ in ts:
        terms.append(E @ B_ @ B_.T @ E.T); E = step @ E
    return np.trapezoid(np.array(terms), ts, axis=0)

T_end, xf = 10.0, np.array([1.0, 0.0, -1.0, 0.0])
rows = []
for eps in (0.5, 0.1, 0.01, 0.001):
    A2, B2 = two_oscillators(eps)
    W = gramian(A2, B2, T_end)
    lam = np.linalg.solve(W, xf)
    ts = np.linspace(0, T_end, 2001)
    u = np.array([(B2.T @ linalg.expm(A2.T * (T_end - t)) @ lam)[0] for t in ts])
    _, _, x_sim = signal.lsim((A2, B2, np.eye(4), np.zeros((4, 1))), u, ts)
    rows.append({"eps": eps, "smallest singular value of C": f"{np.linalg.svd(ctrb(A2, B2), compute_uv=False).min():.1e}",
                 "min energy": f"{xf @ lam:.4g}", "largest |u|": round(np.abs(u).max(), 2), "state reached": np.round(x_sim[-1], 3)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
  eps smallest singular value of C min energy  largest |u|               state reached
0.500                      4.5e-01     0.5637         0.44      [1.0, 0.0, -1.0, -0.0]
0.100                      1.0e-01      9.535         2.35     [1.0, -0.0, -1.0, -0.0]
0.010                      1.0e-02      850.2        22.27     [1.0, -0.0, -1.0, -0.0]
0.001                      1.0e-03  8.422e+04       221.33 [1.001, -0.0, -0.999, -0.0]
```

The minimum-energy input really does drive both oscillators to opposite displacements at rest in every case, which confirms the formula. The price rises steeply as the frequencies approach each other: each tenfold cut in ε multiplies the energy by about a hundred and the largest input by about ten, because the energy goes as 1/ε². At ε = 0.001 the system is still controllable in the yes-or-no sense, but reaching the target takes hundreds of times more force than at ε = 0.1, which no real actuator would supply. The smallest singular value of the controllability matrix shrinks in proportion to ε and gives the same warning without any integration. In design, a nearly uncontrollable direction means one of three fixes: accept that it cannot be controlled, add an actuator that acts on it differently, or change the hardware so the modes differ more.

## 3. Which states can the sensors see?

Observability is the mirror image. With no input, the output is y(t) = Ce^{At}x(0), and the question is whether watching y over a time interval reveals x(0). The output and its derivatives at t = 0 are Cx, CAx, CA²x and so on, so x(0) is determined exactly when the **observability matrix** [C; CA; …; CAⁿ⁻¹] has rank n. A state in its null space produces zero output forever: the sensors are blind to it. Controllability and observability are related by **duality**: (A, C) is observable exactly when (Aᵀ, Cᵀ) is controllable. That symmetry also gives the observer design of the next section.

::: math
\[ \mathcal O = \begin{pmatrix} C \\ CA \\ \vdots \\ CA^{n-1} \end{pmatrix}, \qquad \text{observable} \iff \operatorname{rank}\mathcal O = n \iff (A^{\mathsf T}, C^{\mathsf T}) \text{ controllable} \]
In code: for the cart–pendulum, test four sensor choices: the angle alone, the cart velocity alone, the cart position alone, and position plus angle; for each unobservable case, find the invisible directions; and check duality.
:::

Predict before running: the angle sensor watches the part that falls over. Can the controller work out the full state from the angle alone?

```python type
sensors = {
    "angle only": np.array([[0.0, 0.0, 1.0, 0.0]]),
    "cart velocity only": np.array([[0.0, 1.0, 0.0, 0.0]]),
    "cart position only": np.array([[1.0, 0.0, 0.0, 0.0]]),
    "position and angle": np.array([[1.0, 0.0, 0.0, 0.0], [0.0, 0.0, 1.0, 0.0]]),
}
state_names = ["position", "velocity", "angle", "angular velocity"]
for name, Cs in sensors.items():
    O = obsv(A, Cs)
    rank = np.linalg.matrix_rank(O)
    dual = np.linalg.matrix_rank(ctrb(A.T, Cs.T))
    line = f"{name:20s} rank {rank}  (dual controllability rank {dual})"
    if rank < 4:
        blind = linalg.null_space(O)
        parts = [" + ".join(f"{c:.0f} {state_names[i]}" for i, c in enumerate(v) if abs(c) > 1e-9) for v in blind.T]
        line += "  invisible: " + "; ".join(parts)
    print(line)
```

```output
angle only           rank 2  (dual controllability rank 2)  invisible: -1 position; 1 velocity
cart velocity only   rank 3  (dual controllability rank 3)  invisible: 1 position
cart position only   rank 4  (dual controllability rank 4)
position and angle   rank 4  (dual controllability rank 4)
```

The angle sensor alone sees only half the state: the cart's position and velocity are invisible, because in the linear model the cart's motion does not affect the angle unless a force is applied. A cart drifting at a steady speed leaves the angle unchanged, so the angle alone cannot reveal it. The velocity sensor misses the position, since nothing in the dynamics depends on where along the track the cart is: integrating the velocity would give it only up to an unknown starting point. The cart position alone, surprisingly, is enough. The angle affects the cart's acceleration through the term −mg θ/M, so the second derivative of the position carries information about the angle, and the third about its rate. In every case the dual controllability test gives the same rank. Being able to work out the angle from the position does not mean it is wise to; the next section shows how much noise that would amplify.

## 4. Observers: estimating the hidden states

An **observer** runs a copy of the model alongside the real system, fed by the same input, and corrects it with the difference between the measured and predicted outputs: dx̂/dt = Ax̂ + Bu + L(y − Cx̂). The estimation error e = x − x̂ then obeys ė = (A − LC)e, whatever the input. So the observer gain L is chosen to make A − LC stable and fast, and by duality this is pole placement on (Aᵀ, Cᵀ): place_poles(Aᵀ, Cᵀ) gives Lᵀ. Faster observer poles mean the estimate converges sooner, but larger gains also feed more measurement noise into the estimate. Working out a state from an indirect measurement requires differentiating it, in effect, and differentiation amplifies noise.

::: math
\[ \dot{\hat x} = A\hat x + Bu + L(y - C\hat x), \qquad \dot e = (A - LC)\,e, \qquad L^{\mathsf T} = \operatorname{place}(A^{\mathsf T}, C^{\mathsf T}, \text{poles}) \]
In code: design observers with poles {−6, −7, −8, −9} from the cart position alone and from position plus angle; run each alongside the pendulum under the full-state controller of the previous lesson, starting from a wrong estimate of zero while the pendulum starts at 10°, with sensor noise of standard deviation 0.001 (1 mm and 0.06°); report the gains, how quickly the error falls and how noisy the estimate of the angular velocity is.
:::

Predict before running: both observers have the same poles. Which one will give the noisier estimates?

```python type
K = signal.place_poles(A, B, [-2.0, -2.5, -3.0, -3.5]).gain_matrix

def observer_gain_for(Cs, poles):
    return signal.place_poles(A.T, Cs.T, poles).gain_matrix.T

def run_loop(Cs, Lg, use_estimate, x0, T=6.0, dt=0.001, noise=0.0, seed=0):
    rng = np.random.default_rng(seed)
    x, xh = np.array(x0, float), np.zeros(4)
    n = int(round(T / dt)); X, XH, U = np.zeros((n, 4)), np.zeros((n, 4)), np.zeros(n)
    for k in range(n):
        y = Cs @ x + noise * rng.normal(size=Cs.shape[0])
        u = float((-K @ (xh if use_estimate else x))[0])
        X[k], XH[k], U[k] = x, xh, u
        x = x + dt * (A @ x + B[:, 0] * u)
        xh = xh + dt * (A @ xh + B[:, 0] * u + Lg @ (y - Cs @ xh))
    return np.arange(n) * dt, X, XH, U

x0 = [0.0, 0.0, math.radians(10), 0.0]
obs_poles = [-6.0, -7.0, -8.0, -9.0]
rows = []
for name in ("cart position only", "position and angle"):
    Cs = sensors[name]
    Lg = observer_gain_for(Cs, obs_poles)
    t, X, XH, U = run_loop(Cs, Lg, use_estimate=False, x0=x0, noise=0.001)
    err = np.linalg.norm(X - XH, axis=1)
    late = t > 4
    rows.append({"sensors": name, "largest gain in L": round(np.abs(Lg).max(), 1),
                 "observer poles": np.round(np.sort(np.linalg.eigvals(A - Lg @ Cs).real), 2),
                 "error at t=0.5": round(err[int(0.5 / 0.001)], 4), "error at t=2": round(err[int(2 / 0.001)], 4),
                 "noise in angular-velocity estimate (deg/s)": round(math.degrees(np.std(XH[late, 3] - X[late, 3])), 2)})
print(pd.DataFrame(rows).to_string(index=False))
```

```output
           sensors  largest gain in L           observer poles  error at t=0.5  error at t=2  noise in angular-velocity estimate (deg/s)
cart position only             5843.8 [-9.0, -8.0, -7.0, -6.0]          0.3869        0.0120                                        1.61
position and angle               76.8 [-9.0, -8.0, -7.0, -6.0]          0.1223        0.0004                                        0.03
```

Both observers converge, as their poles promise: the error between the true and estimated states falls from its starting value to almost nothing within two seconds. Their gains differ enormously. To work out the angle from the cart position alone, the observer needs gains in the thousands, because it is effectively differentiating the position twice and three times. Then 1 mm of position noise becomes a jitter of 1.6°/s in the angular-velocity estimate. With the angle measured directly, the largest gain is 77, the jitter is 0.03°/s, fifty times smaller, and the estimate also converges faster. Observability says that the angle can be worked out from the position; the gain shows what that costs. This is the observer version of the energy result in section 2: a barely observable state can be estimated only by amplifying noise. Kalman's answer, in the next lesson, chooses the gain from the noise levels themselves.

::: challenge An observer gain by duality [medium]
Write `observer_gain(A, C, poles)` returning the n × p gain L such that the eigenvalues of A − LC are the given poles, using signal.place_poles on the transposed problem.
```python starter
def observer_gain(A, C, poles):
    return signal.place_poles(np.asarray(A).T, np.asarray(C).T, poles).gain_matrix
```
```python solution
def observer_gain(A, C, poles):
    return signal.place_poles(np.asarray(A).T, np.asarray(C).T, poles).gain_matrix.T
```
```python test
_A = np.array([[0.0, 1.0], [2.0, -1.0]]); _C = np.array([[1.0, 0.0]])
_L = observer_gain(_A, _C, [-4.0, -5.0])
assert _L.shape == (2, 1), "L has one column per output and one row per state."
assert np.allclose(np.sort(np.linalg.eigvals(_A - _L @ _C).real), [-5.0, -4.0]), "A - LC must have the requested eigenvalues."
"SUCCESS: You designed an observer gain by duality."
```
Hint: the eigenvalues of A − LC equal those of its transpose Aᵀ − CᵀLᵀ, which is a state-feedback problem with gain Lᵀ.
:::

## 5. Closing the loop on estimates: separation

Now feed the controller the estimate instead of the true state: u = −Kx̂. Write the combined system in terms of x and the error e = x − x̂. Then ẋ = (A − BK)x + BKe and ė = (A − LC)e. This is block triangular, so the eigenvalues of the whole loop are the controller's poles together with the observer's poles. This is the **separation principle**: the controller and the observer can be designed separately, and putting them together moves neither set of poles. The observer's error still affects the transient, though: while x̂ is wrong, the controller acts on wrong information. The usual rule makes the observer poles a few times faster than the controller's, so the estimate settles before it matters much.

::: math
\[ \frac{d}{dt}\begin{pmatrix} x \\ e \end{pmatrix} = \begin{pmatrix} A - BK & BK \\ 0 & A - LC \end{pmatrix}\begin{pmatrix} x \\ e \end{pmatrix}, \qquad \operatorname{eig} = \operatorname{eig}(A - BK) \cup \operatorname{eig}(A - LC) \]
In code: with position and angle measured, form the combined 8 × 8 matrix in (x, x̂) coordinates and compare its eigenvalues with the two separate sets; then balance the pendulum from 10° with full-state feedback, with observer-based feedback from a wrong initial estimate, and with an observer three times slower; compare the largest angle, the cart travel and the largest force.
:::

Predict before running: the observer starts out believing the pendulum is upright when it is at 10°. Will the observer-based loop let the angle grow larger than the full-state loop does?

```python type
Cs = sensors["position and angle"]
Lg = observer_gain_for(Cs, obs_poles)
big = np.block([[A, -B @ K], [Lg @ Cs, A - B @ K - Lg @ Cs]])
print("eigenvalues of the combined loop:", np.round(np.sort(np.linalg.eigvals(big).real), 3))
print("controller poles", np.round(np.sort(np.linalg.eigvals(A - B @ K).real), 3), " observer poles", np.round(np.sort(np.linalg.eigvals(A - Lg @ Cs).real), 3))
rows = []
fig, ax = plt.subplots(figsize=(7, 3))
cases = [("full state (no observer)", Lg, False), ("observer poles -6..-9", Lg, True),
         ("observer poles -2..-3 (slow)", observer_gain_for(Cs, [-2.0, -2.2, -2.8, -3.0]), True)]
for name, L_case, use_est in cases:
    t, X, XH, U = run_loop(Cs, L_case, use_estimate=use_est, x0=x0, T=8.0)
    rows.append({"loop": name, "largest angle (deg)": round(math.degrees(np.abs(X[:, 2]).max()), 2),
                 "max cart travel (m)": round(np.abs(X[:, 0]).max(), 3), "largest |force| (N)": round(np.abs(U).max(), 2),
                 "angle at t=8 (deg)": round(math.degrees(X[-1, 2]), 4)})
    ax.plot(t, np.degrees(X[:, 2]), label=name)
print(pd.DataFrame(rows).to_string(index=False))
ax.set_xlabel("t (s)"); ax.set_ylabel("angle (deg)"); ax.legend(fontsize=8); ax.set_title("balancing with estimated states"); plt.show()
```

```output
eigenvalues of the combined loop: [-9.  -8.  -7.  -6.  -3.5 -3.  -2.5 -2. ]
controller poles [-3.5 -3.  -2.5 -2. ]  observer poles [-9. -8. -7. -6.]
                        loop  largest angle (deg)  max cart travel (m)  largest |force| (N)  angle at t=8 (deg)
    full state (no observer)                10.00                0.311                 6.19              0.0001
       observer poles -6..-9                10.02                0.270                 6.27             -0.0001
observer poles -2..-3 (slow)                10.24                0.461                 4.01             -0.0034
```

The eight eigenvalues of the combined loop are exactly the four controller poles and the four observer poles, as the separation principle says. In the simulation, the full-state controller acts at once on the true 10° angle. The observer-based controller starts out believing the pendulum is upright, so for the first instant it does too little. Because the angle is measured, a fast observer corrects its belief within a fraction of a second: the angle reaches only 10.02° and the run is almost indistinguishable from full-state feedback. With an observer as slow as the controller, the estimate lags for longer. The controller under-reacts at first, using less force (4.0 N against 6.2 N), so the pendulum leans further, to 10.24°, and the cart has to travel 0.46 m instead of 0.31 m to catch it. With the angle measured directly the penalty stays small even then; with only the cart position measured, a slow or wrong estimate would cost far more. All three loops end balanced, because all the poles are stable, but the transients show why observers are made faster than controllers, limited only by the noise they amplify. The next lesson treats that noise directly: the Kalman filter chooses the observer gain that best balances trust in the model against trust in the sensors.

## Reference: controllability and observability

- Controllable ⇔ rank [B AB … Aⁿ⁻¹B] = n; the null space of 𝒞ᵀ gives the directions no input can move; place_poles fails if they are unstable or must move.
- Gramian W = ∫e^{At}BBᵀe^{Aᵀt}dt; minimum energy x_fᵀW⁻¹x_f; nearly uncontrollable directions cost energy ~ 1/(small singular value)².
- Observable ⇔ rank [C; CA; …; CAⁿ⁻¹] = n; null-space states give zero output; duality: (A, C) observable ⇔ (Aᵀ, Cᵀ) controllable.
- Observer dx̂/dt = Ax̂ + Bu + L(y − Cx̂); error obeys ė = (A − LC)e; L from place_poles(Aᵀ, Cᵀ); big gains amplify noise.
- Separation: closed-loop poles = eig(A − BK) ∪ eig(A − LC); make the observer a few times faster than the controller.

As a transfer task, give the cart–pendulum only the angle sensor plus a cart velocity sensor, decide from the observability matrix whether the full state can be estimated, and if not, explain physically what stays hidden and what a controller built on that estimate would do to the cart over a long run. The next lesson is the Kalman filter.
