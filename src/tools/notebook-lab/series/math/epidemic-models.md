# Epidemic models

In 1927 William Kermack and Anderson McKendrick, a chemist and a physician working in Edinburgh, wrote down three differential equations for an epidemic. Their model divides a population into the **susceptible** (S), who can catch the disease, the **infectious** (I), who can pass it on, and the **recovered** (R), who are immune. From those three boxes and two rates follow the ideas that shaped the response to every outbreak since: the basic reproduction number R₀, the threshold below which an outbreak fizzles, herd immunity, the final size of an epidemic, and why it overshoots. During the COVID-19 pandemic, versions of these equations informed decisions affecting billions of people.

This lesson builds the **SIR model** and simulates it, then uses its structure, a conserved quantity like the one in [predator–prey systems](#/notebook-lab?lesson=math-predator-prey), to find the epidemic's peak and final size without simulating. It shows how R₀ is estimated from the early growth rate, and why that estimate depends on assumptions about the disease's timeline. It tests how the timing of an intervention changes the outcome, and finally adds births and deaths, which make a disease endemic and explain why childhood diseases such as measles came back in regular waves before vaccination.

Prerequisites: [predator–prey systems](#/notebook-lab?lesson=math-predator-prey), [equilibria and stability](#/notebook-lab?lesson=math-equilibria-and-stability) and [logistic growth](#/notebook-lab?lesson=math-logistic-growth). Run the demos in order: the first one imports the libraries the rest use.

## 1. The SIR model and R₀

People meet, and when a susceptible person meets an infectious one the disease may pass. If each infectious person makes enough contacts to infect β people per day *in a fully susceptible population*, then with only a fraction S/N susceptible they infect βS/N per day. Each infectious person recovers at rate γ, so the infectious period lasts 1/γ days on average. That gives S′ = −βSI/N, I′ = βSI/N − γI and R′ = γI, with S + I + R = N constant.

The key number is R₀ = β/γ, the number of people one case infects, on average, in a fully susceptible population: an infection rate times an infectious period. Since I′ = γI(R₀S/N − 1), the number of cases grows only while R₀S/N > 1. If R₀ < 1 an outbreak dies out at once. If R₀ > 1 it grows until enough people are immune that S falls to N/R₀, and that is exactly when the infections peak. Dividing I′ by S′ gives a conserved quantity, S + I − (N/R₀) ln S, which gives the size of the peak without solving anything: from a tiny start, the peak infectious fraction is 1 − (1 + ln R₀)/R₀.

::: math
\[ S' = -\beta\frac{SI}{N},\quad I' = \beta\frac{SI}{N} - \gamma I,\quad R' = \gamma I; \qquad R_0 = \frac\beta\gamma; \qquad \text{peak at } S = \frac N{R_0}, \quad \frac{I_{\max}}N = 1 - \frac{1 + \ln R_0}{R_0} \]
In code: for a city of a million with R₀ = 2.5 and an infectious period of 7 days, starting from 10 cases, simulate 300 days, find the peak, and compare its timing and size with the formulas; then repeat with R₀ = 0.9.
:::

Predict before running: at the peak, what fraction of the city is infectious at the same time?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.optimize import brentq

N = 1e6
gamma = 1 / 7
def sir(R0, I0=10.0, T=300, beta_of_t=None):
    beta = R0 * gamma
    def rhs(t, s):
        b = beta if beta_of_t is None else beta_of_t(t)
        S, I, R = s
        return [-b * S * I / N, b * S * I / N - gamma * I, gamma * I]
    ts = np.linspace(0, T, 3001)
    return ts, solve_ivp(rhs, (0, T), [N - I0, I0, 0.0], t_eval=ts, rtol=1e-9, atol=1e-6, max_step=1.0).y
for R0 in (2.5, 0.9):
    ts, (S, I, R) = sir(R0)
    i = int(np.argmax(I))
    print(f"R0 = {R0}: peak {I[i]:,.0f} infectious ({I[i] / N:.2%}) on day {ts[i]:.0f}; S at peak {S[i] / N:.3f} (N/R0 = {1 / R0:.3f}); ever infected by day 300: {R[-1] + I[-1]:,.0f}")
print(f"formula for the peak with R0 = 2.5: {1 - (1 + math.log(2.5)) / 2.5:.2%}")
ts, (S, I, R) = sir(2.5)
plt.plot(ts, S / N, label="S"); plt.plot(ts, I / N, label="I"); plt.plot(ts, R / N, label="R"); plt.xlabel("day"); plt.legend(); plt.show()
```

```output
R0 = 2.5: peak 233,486 infectious (23.35%) on day 56; S at peak 0.401 (N/R0 = 0.400); ever infected by day 300: 892,646
R0 = 0.9: peak 10 infectious (0.00%) on day 0; S at peak 1.000 (N/R0 = 1.111); ever infected by day 300: 99
formula for the peak with R0 = 2.5: 23.35%
```

With R₀ = 2.5 the epidemic peaks on day 56 with about 23% of the city infectious at once, 233,000 people, matching the formula's 23.35%. At that moment S/N is 0.401, essentially 1/R₀ = 0.400: the epidemic turns when each case infects fewer than one other person on average. With R₀ = 0.9 the ten initial cases never become more than ten, and by day 300 only about 99 people have ever been infected. The threshold at R₀ = 1 is the difference between a handful of cases and most of the city.

::: challenge The peak of an epidemic [medium]
Write `peak_fraction(R0)` returning the largest fraction of the population infectious at once in an SIR epidemic that starts from a tiny number of cases in a fully susceptible population. Return 0 if R0 ≤ 1.
```python starter
def peak_fraction(R0):
    return 1 - 1 / R0
```
```python solution
def peak_fraction(R0):
    if R0 <= 1:
        return 0.0
    return 1 - (1 + math.log(R0)) / R0
```
```python test
assert abs(peak_fraction(2.5) - np.max(sir(2.5)[1][1]) / N) < 1e-3, "Matches the simulated peak for R0 = 2.5."
assert peak_fraction(0.9) == 0.0, "No epidemic below the threshold."
assert abs(peak_fraction(15) - (1 - (1 + math.log(15)) / 15)) < 1e-12 and peak_fraction(15) > 0.7, "Measles-like R0: over 70% infectious at once in a fully susceptible population."
"SUCCESS: You found the peak from the conserved quantity."
```
Hint: S + I − (N/R₀) ln S is conserved. At the start S ≈ N and I ≈ 0; at the peak S = N/R₀. Divide by N and solve for I/N.
:::

## 2. The final size and the overshoot

How many people are infected in total? Applying the same conserved quantity between the start and the end, when I = 0, gives the **final size equation**: if z is the fraction ever infected, then 1 − z = e^{−R₀z}. It has no algebraic solution, but a root finder solves it in a moment. With R₀ = 2.5, about 89% of the population is infected before the epidemic ends.

Compare that with the **herd immunity threshold**, 1 − 1/R₀, the fraction that must be immune for cases to stop growing: 60% for R₀ = 2.5. The epidemic does not stop at the threshold, because at the peak there are still many infectious people, and each infects nearly one more as the epidemic declines. The difference, about 29% of the population here, is the **overshoot**: infections that happen after herd immunity has been reached. Vaccination avoids it, since vaccinating 60% before an outbreak stops it reaching any size at all.

::: math
\[ 1 - z = e^{-R_0 z}, \qquad \text{herd immunity threshold } h = 1 - \frac1{R_0}, \qquad \text{overshoot} = z - h \]
In code: solve the final size equation with `brentq` for R₀ from 1.2 to 6, compare with simulation for R₀ = 2.5, and print the herd immunity threshold and the overshoot.
:::

Predict before running: with R₀ = 1.5, a mild disease, what fraction is eventually infected?

```python type
def final_size(R0):
    return brentq(lambda z: 1 - z - math.exp(-R0 * z), 1e-9, 1)
ts, (S, I, R) = sir(2.5, T=600)
print(f"R0 = 2.5: final size from the equation {final_size(2.5):.4f}, from simulation {R[-1] / N:.4f}")
print("  R0   final size   herd immunity   overshoot")
for R0 in (1.2, 1.5, 2.0, 2.5, 4.0, 6.0):
    z, h = final_size(R0), 1 - 1 / R0
    print(f"{R0:5.1f}   {z:9.3f}   {h:12.3f}   {z - h:9.3f}")
```

```output
R0 = 2.5: final size from the equation 0.8926, from simulation 0.8926
  R0   final size   herd immunity   overshoot
  1.2       0.314          0.167       0.147
  1.5       0.583          0.333       0.249
  2.0       0.797          0.500       0.297
  2.5       0.893          0.600       0.293
  4.0       0.980          0.750       0.230
  6.0       0.997          0.833       0.164
```

The equation gives a final size of 0.8926 for R₀ = 2.5, and the simulation, run for 600 days, agrees to four decimals. Even a mild disease with R₀ = 1.5 eventually infects about 58% of a susceptible population, nearly twice its herd immunity threshold of 33%. The overshoot is largest, about 30% of the population, for R₀ between 2 and 2.5, and shrinks for very infectious diseases simply because nearly everyone is infected anyway.

::: challenge Final size [medium]
Write `final_size_fraction(R0)` returning the fraction of a fully susceptible population eventually infected in an SIR epidemic, the positive solution of 1 − z = e^{−R₀z}. Return 0 if R0 ≤ 1.
```python starter
def final_size_fraction(R0):
    return 1 - 1 / R0 if R0 > 1 else 0.0
```
```python solution
def final_size_fraction(R0):
    if R0 <= 1:
        return 0.0
    return brentq(lambda z: 1 - z - math.exp(-R0 * z), 1e-12, 1)
```
```python test
assert abs(final_size_fraction(2.5) - 0.8926) < 1e-4, "R0 = 2.5: about 89%."
assert abs(final_size_fraction(1.5) - 0.5828) < 1e-4, "Even R0 = 1.5 infects 58%."
assert final_size_fraction(0.8) == 0.0, "No epidemic below threshold."
"SUCCESS: You solved the final size equation."
```
Hint: z = 0 always solves the equation, so search for the root in (ε, 1]; `brentq` needs the function to change sign between the ends.
:::

## 3. Estimating R₀ from early growth

Early in an outbreak almost everyone is susceptible, so I′ ≈ (β − γ)I and cases grow exponentially at rate r = γ(R₀ − 1). Counting cases gives r, typically through the doubling time ln 2/r, and if the infectious period 1/γ is known, R₀ = 1 + r/γ. This is how R₀ was estimated in the first weeks of COVID-19.

The estimate depends on the model's timeline. Many diseases have a **latent** period, when a person is infected but not yet infectious. The SEIR model adds an exposed box E, entered on infection and left at rate σ. With the same infectious period, a latent period makes each generation of infection take longer, so the same observed growth rate implies a larger R₀: R₀ = (1 + r/σ)(1 + r/γ). Getting the timeline wrong can make R₀ estimates differ substantially, which mattered when deciding how strong interventions needed to be.

::: math
\[ \text{SIR: } r = \gamma(R_0 - 1) \Rightarrow R_0 = 1 + \frac r\gamma; \qquad \text{SEIR: } E' = \beta\frac{SI}N - \sigma E,\ I' = \sigma E - \gamma I \Rightarrow R_0 = \Big(1 + \frac r\sigma\Big)\Big(1 + \frac r\gamma\Big) \]
In code: simulate an SEIR epidemic with R₀ = 3, a 4-day latent period and a 7-day infectious period, measure the early growth rate and doubling time, and compare the R₀ inferred with and without the latent period.
:::

Predict before running: if someone ignores the latent period, will they overestimate or underestimate R₀?

```python type
R0_true, latent, infectious = 3.0, 4.0, 7.0
sigma, g2 = 1 / latent, 1 / infectious
beta = R0_true * g2
def seir(t, s):
    S, E, I, R = s
    return [-beta * S * I / N, beta * S * I / N - sigma * E, sigma * E - g2 * I, g2 * I]
ts = np.linspace(0, 60, 601)
sol = solve_ivp(seir, (0, 60), [N - 10, 0, 10, 0], t_eval=ts, rtol=1e-10, atol=1e-8).y
window = (ts >= 20) & (ts <= 50)
r = np.polyfit(ts[window], np.log(sol[2][window]), 1)[0]
print(f"early growth rate r = {r:.4f} per day, doubling time {math.log(2) / r:.2f} days")
print(f"R0 inferred with SIR (ignoring the latent period): {1 + r / g2:.3f}")
print(f"R0 inferred with SEIR: {(1 + r / sigma) * (1 + r / g2):.3f}  (true {R0_true})")
```

```output
early growth rate r = 0.1348 per day, doubling time 5.14 days
R0 inferred with SIR (ignoring the latent period): 1.944
R0 inferred with SEIR: 2.992  (true 3.0)
```

The epidemic grows at about 0.14 per day, doubling every 5 days or so. Ignoring the latent period, the SIR formula infers R₀ ≈ 2.0, an underestimate by a third; the SEIR formula recovers the true value of 3.00. The same doubling time can mean very different R₀ values, and the herd immunity threshold that follows, 50% or 67%, depends on getting the timeline right.

::: challenge R₀ from a doubling time [medium]
Write `seir_R0(doubling_days, latent_days, infectious_days)` returning R₀ for an SEIR epidemic whose cases double every `doubling_days` days in the early phase, using R₀ = (1 + r·L)(1 + r·D) with r = ln 2/doubling time, L the latent period and D the infectious period.
```python starter
def seir_R0(doubling_days, latent_days, infectious_days):
    r = math.log(2) / doubling_days
    return 1 + r * infectious_days
```
```python solution
def seir_R0(doubling_days, latent_days, infectious_days):
    r = math.log(2) / doubling_days
    return (1 + r * latent_days) * (1 + r * infectious_days)
```
```python test
assert abs(seir_R0(math.log(2) / r, latent, infectious) - 3.0) < 0.01, "Recovers the demo's R0 from its doubling time."
assert abs(seir_R0(5, 0, 7) - (1 + math.log(2) / 5 * 7)) < 1e-12, "No latent period: the SIR formula."
assert seir_R0(3, 5, 5) > seir_R0(3, 0, 10), "A latent period raises R0 for the same growth, even with the same total time."
"SUCCESS: You inferred R0 from early growth."
```
Hint: First convert the doubling time to a growth rate, r = ln 2/doubling time; then multiply the two factors (1 + rL) and (1 + rD).
:::

## 4. When to intervene

Interventions such as distancing reduce β, and with it the effective reproduction number. The demo applies a 60-day intervention that halves transmission, bringing R₀ = 2.5 down to 1.25, starting on different days. Too late, and the epidemic has largely run its course. But too early is not ideal either: the intervention suppresses cases while few people are immune, and when it is lifted the epidemic resumes almost unchanged in a second wave.

The best single intervention, for minimising the peak, is timed so that the epidemic is near its peak when it is lifted, with the population close to herd immunity. This sensitivity to timing, which comes entirely from the nonlinear term SI, is why modellers in 2020 stressed that interventions had to be sustained or repeated until vaccines arrived: a temporary measure delays an epidemic more than it shrinks it, unless something, such as a vaccine, changes the susceptible population in the meantime.

::: math
\[ \beta(t) = \begin{cases} 0.5\,\beta_0 & t_0 \le t < t_0 + 60 \\ \beta_0 & \text{otherwise} \end{cases} \qquad R_0 = 2.5 \to 1.25 \text{ during the intervention} \]
In code: run the R₀ = 2.5 epidemic with no intervention and with the 60-day halving starting on day 10, 40, 60 and 90, and compare the peak, its timing and the final size.
:::

Predict before running: which start day gives the lowest peak?

```python type
print("start day   peak infectious   peak day   final size")
for t0 in (None, 10, 40, 60, 90):
    bt = None if t0 is None else (lambda t, t0=t0: 0.5 * 2.5 * gamma if t0 <= t < t0 + 60 else 2.5 * gamma)
    ts, (S, I, R) = sir(2.5, T=600, beta_of_t=bt)
    i = int(np.argmax(I))
    label = "none" if t0 is None else f"day {t0}"
    print(f"{label:9s}   {I[i] / N:14.1%}   {ts[i]:8.0f}   {R[-1] / N:9.1%}")
    plt.plot(ts, I / N, label=label)
plt.xlim(0, 400); plt.legend(); plt.xlabel("day"); plt.ylabel("infectious fraction"); plt.show()
```

```output
start day   peak infectious   peak day   final size
none                 23.3%         56       89.3%
day 10               23.2%        106       89.2%
day 40                5.4%         55       77.2%
day 60               23.3%         56       80.7%
day 90               23.3%         56       88.9%
```

Without intervention the peak reaches 23.3% on day 56. Starting on day 10 achieves almost nothing: the epidemic is delayed by 50 days and then peaks just as high, 23.2%, as a second wave once the intervention ends. Starting on day 40, shortly before the natural peak, cuts the peak to 5.4%, a quarter of its size, and lowers the final size to 77%, because by the time transmission returns to normal on day 100 the population is close to herd immunity. Starting on day 60 or 90 is too late for the peak, which has already happened on day 56, though the day-60 intervention still trims the overshoot, to a final size of 80.7%. Timing changes the peak far more than the total.

## 5. Endemic diseases and recurrent waves

Over years, births bring new susceptible people into a population. Adding births and deaths at rate μ (so that 1/μ is the life expectancy) gives S′ = μN − βSI/N − μS, I′ = βSI/N − (γ + μ)I. Now R₀ = β/(γ + μ), and when R₀ > 1 there is an **endemic equilibrium** where the disease persists forever, with S* = N/R₀. The Jacobian at that equilibrium has complex eigenvalues: disturbances die out in damped oscillations, a series of epidemic waves.

For measles, with R₀ about 15, an infectious period of about a week and a life expectancy of 70 years, the oscillation period is about 2 years, close to the two-year cycle seen in measles records from cities such as London before vaccination. Vaccinating a fraction p of newborns removes them from the susceptible flow, multiplying the effective R₀ by 1 − p, so the disease is eliminated if p > 1 − 1/R₀: 93% for measles, which is why outbreaks return whenever vaccination coverage slips.

::: math
\[ S' = \mu N - \beta\frac{SI}N - \mu S,\quad I' = \beta\frac{SI}N - (\gamma + \mu)I, \qquad R_0 = \frac{\beta}{\gamma + \mu},\quad \frac{S^*}N = \frac1{R_0},\quad \frac{I^*}N = \frac{\mu}{\gamma + \mu}\Big(1 - \frac1{R_0}\Big) \]
In code: in units of years, with R₀ = 15, an infectious period of one week and a life expectancy of 70 years, find the endemic equilibrium, its eigenvalues and the oscillation period, then simulate 40 years from a disturbed state and measure the period of the waves; finally check the vaccination threshold.
:::

Predict before running: the waves have a two-year period. How quickly do they die away?

```python type
mu, g3, R0m = 1 / 70, 52.0, 15.0
b3 = R0m * (g3 + mu)
s_eq, i_eq = 1 / R0m, mu / (g3 + mu) * (1 - 1 / R0m)
Jm = np.array([[-b3 * i_eq - mu, -b3 * s_eq], [b3 * i_eq, b3 * s_eq - (g3 + mu)]])
lam = np.linalg.eigvals(Jm)
print(f"endemic equilibrium: S/N = {s_eq:.4f}, I/N = {i_eq:.2e}; eigenvalues {np.round(lam, 4)}")
print(f"predicted period 2 pi / Im(lambda) = {2 * math.pi / abs(lam[0].imag):.2f} years; amplitude halves every {math.log(2) / -lam[0].real:.1f} years")
rhs = lambda t, s: [mu - b3 * s[0] * s[1] - mu * s[0], b3 * s[0] * s[1] - (g3 + mu) * s[1]]
ts = np.linspace(0, 40, 40001)
sol = solve_ivp(rhs, (0, 40), [s_eq * 1.1, i_eq], t_eval=ts, method="LSODA", rtol=1e-10, atol=1e-14).y
peaks = ts[1:-1][(sol[1][1:-1] > sol[1][:-2]) & (sol[1][1:-1] > sol[1][2:])]
print("epidemic peaks in years:", np.round(peaks[:8], 2), "; mean spacing", round(float(np.mean(np.diff(peaks[:8]))), 2))
print(f"vaccination needed to eliminate: p > 1 - 1/R0 = {1 - 1 / R0m:.1%}")
plt.plot(ts, sol[1] * 1e5); plt.xlabel("years"); plt.ylabel("infectious per 100,000"); plt.show()
```

```output
endemic equilibrium: S/N = 0.0667, I/N = 2.56e-04; eigenvalues [-0.1071+3.2236j -0.1071-3.2236j]
predicted period 2 pi / Im(lambda) = 1.95 years; amplitude halves every 6.5 years
epidemic peaks in years: [ 0.36  2.45  4.5   6.51  8.5  10.47 12.44 14.4 ] ; mean spacing 2.01
vaccination needed to eliminate: p > 1 - 1/R0 = 93.3%
```

At the endemic equilibrium a fifteenth of the population is susceptible and about 26 in every 100,000 are infectious at any moment. The eigenvalues are complex, with a real part of about −0.11 per year and an imaginary part giving a period of about 1.95 years. The simulation, started with 10% too many susceptible people, produces a series of epidemic waves about 2.0 years apart, slightly longer than predicted because the first waves are large rather than small disturbances, shrinking by half every 6.5 years or so, just as the eigenvalues predict. Eliminating the disease needs more than 93% of each birth cohort vaccinated.

## Reference: epidemic models

- SIR: S′ = −βSI/N, I′ = βSI/N − γI, R′ = γI; R₀ = β/γ; cases grow while R₀S/N > 1.
- Peak when S = N/R₀, with I_max/N = 1 − (1 + ln R₀)/R₀; final size z solves 1 − z = e^{−R₀z}.
- Herd immunity threshold 1 − 1/R₀; the epidemic overshoots it.
- Early growth r: SIR R₀ = 1 + r/γ; SEIR R₀ = (1 + r/σ)(1 + r/γ); the timeline matters.
- A temporary intervention mainly delays an epidemic; its timing decides how much it lowers the peak.
- With births and deaths: endemic equilibrium S* = N/R₀, damped waves (measles ≈ 2 years); eliminate by vaccinating p > 1 − 1/R₀.

As a transfer task, model a school of 1,000 students with an influenza-like illness, R₀ = 1.8 and a 3-day infectious period, starting from 2 cases. Find the peak day and the number of absences at the peak if infectious students stay home, then work out what fraction must be vaccinated beforehand to prevent an outbreak, and how much a vaccination level 10 points below that still reduces the final size. The next lesson uses the same mass-action reasoning for molecules instead of people: chemical reaction kinetics.
