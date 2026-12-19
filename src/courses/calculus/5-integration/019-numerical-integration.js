// FILE: src/content/chapter-4/12-numerical-integration.js
import trapezoidRuleUrl from '../diagrams/calc-trapezoid-rule.svg?url';
import simpsonsRuleUrl from '../diagrams/calc-simpsons-rule.svg?url';
export default {
  id: 'ch4-012',
  slug: 'numerical-integration',
  chapter: 4,
  order: 12,
  title: 'Numerical Integration',
  subtitle: 'Approximating definite integrals when antiderivatives do not exist — midpoint, trapezoidal, and Simpson\'s rules',
  tags: ['numerical integration', 'trapezoid', 'Simpson', 'midpoint', 'error bounds', 'approximation', 'quadrature'],

  hook: {
    question: 'How do you compute ∫₀¹ e^(−x²) dx? This function has no elementary antiderivative — no combination of polynomials, trig functions, exponentials, and logarithms will give you an answer. Yet the integral exists (it is about 0.7468). Numerical integration provides systematic methods to approximate any definite integral to arbitrary precision, complete with guaranteed error bounds.',
    realWorldContext: 'Numerical integration is one of the most widely used computational techniques in science and engineering. Weather prediction models integrate atmospheric equations at millions of grid points. Finite element analysis (used in bridge design, aircraft engineering, and crash simulations) is fundamentally numerical integration over complex domains. Monte Carlo integration computes high-dimensional integrals in finance (option pricing), physics (particle scattering), and machine learning (Bayesian inference). Modern graphics/path tracing evaluates the rendering equation by sampling and averaging illumination integrals over light directions. GPS satellites compute orbital integrals numerically. Every spreadsheet "SUM" over a column of measured data is a crude numerical integral.',
    previewVisualizationId: 'RiemannSum',
  },

  intuition: {
    blocks: [
      {
        type: 'prose',
        paragraphs: [
      'Numerical integration goes back to the original idea of Riemann sums: approximate the area under a curve by summing the areas of simple shapes. The question is not WHETHER we can approximate (we always can), but HOW ACCURATELY and HOW EFFICIENTLY. Different methods use different shapes — rectangles, trapezoids, parabolic arcs — and achieve different levels of accuracy for the same number of function evaluations.',
      'The midpoint rule uses rectangles whose height is the function value at the midpoint of each subinterval. If you divide $[a,b]$ into $n$ equal subintervals of width $h = (b-a)/n$, the midpoint rule gives $M_n = h\\sum_{i=1}^{n} f(\\bar{x}_i)$, where $\\bar{x}_i = a + (i-1/2)h$ is the midpoint of the $i$-th subinterval. Geometrically, each rectangle touches the curve at the center, which tends to balance overestimates and underestimates.',
        ],
      },
      {
        type: 'prose',
        paragraphs: [
      'The trapezoidal rule replaces each rectangle with a trapezoid: connect the function values at the left and right endpoints with a straight line. The area of each trapezoid is $h \\cdot [f(x_i) + f(x_{i+1})]/2$. Summing: $T_n = h[f(x_0)/2 + f(x_1) + f(x_2) + \\cdots + f(x_{n-1}) + f(x_n)/2]$. The first and last function values get half weight; all interior points get full weight. The trapezoidal rule is exact for linear functions.',
      'Simpson\'s rule is the star of numerical integration. Instead of fitting a straight line through two points, it fits a parabola through three consecutive points. Over two subintervals $[x_{i-1}, x_{i+1}]$, the area under the parabola is $(h/3)[f(x_{i-1}) + 4f(x_i) + f(x_{i+1})]$. Summing over all pairs (requiring $n$ to be even): $S_n = (h/3)[f(x_0) + 4f(x_1) + 2f(x_2) + 4f(x_3) + \\cdots + 4f(x_{n-1}) + f(x_n)]$. The coefficients alternate: 1, 4, 2, 4, 2, ..., 4, 1.',
      'The error bounds reveal why Simpson\'s rule is so powerful. Midpoint rule: $|E_M| \\leq (b-a)^3/(24n^2) \\cdot \\max|f\'\'|$. Trapezoidal rule: $|E_T| \\leq (b-a)^3/(12n^2) \\cdot \\max|f\'\'|$. Both have errors that shrink like $1/n^2$ — doubling $n$ cuts the error by a factor of 4. Simpson\'s rule: $|E_S| \\leq (b-a)^5/(180n^4) \\cdot \\max|f^{(4)}|$. The error shrinks like $1/n^4$ — doubling $n$ cuts the error by a factor of 16! Simpson\'s rule with just $n = 10$ often gives 8+ digits of accuracy.',
        ],
      },
      { type: 'image', src: trapezoidRuleUrl, alt: 'Trapezoidal rule diagram with error bound |ET| ≤ K(b−a)³/(12n²)', caption: 'Trapezoidal rule: connect function values with straight lines. Error is O(1/n²) — much better than left/right sums.' },
      {
        type: 'prose',
        paragraphs: [
      'An important relationship: Simpson\'s rule is a weighted average of the midpoint and trapezoidal rules: $S_{2n} = (2M_n + T_n)/3$. This means you can compute $M_n$ and $T_n$ and combine them to get $S_{2n}$ for free, effectively tripling your accuracy without additional function evaluations.',
      'When do you NEED numerical methods? (1) The integrand has no elementary antiderivative: $e^{-x^2}$, $\\sin(x)/x$, $\\sqrt{1+x^4}$. (2) The function is given by data (measured temperatures, experimental readings) rather than a formula — you cannot find an antiderivative of a table. (3) The antiderivative exists but is too complicated to evaluate reliably (some partial fraction or trig sub results). In all these cases, numerical integration gives the answer directly.',
        ],
      },
      { type: 'image', src: simpsonsRuleUrl, alt: "Simpson's rule 1,4,2,4,1 coefficients and error bound formula", caption: "Simpson's rule fits parabolas through triples of points — its error is O(1/n⁴), making it far more accurate than trapezoids." },
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Which Method to Use',
        body: 'For quick hand calculations: Trapezoidal rule (simple formula, easy to remember).\nFor high accuracy with few points: Simpson\'s rule (error ∝ 1/n⁴).\nFor data from experiments: Trapezoidal rule (only needs function values at endpoints).\nFor computer implementations: Adaptive Simpson\'s (automatically chooses n to meet a target accuracy).',
      },
      {
        type: 'warning',
        title: 'Simpson\'s Rule Requires Even n',
        body: 'Simpson\'s rule fits parabolas through groups of THREE points, spanning TWO subintervals. This requires n (the number of subintervals) to be EVEN. If you use odd n, the formula does not apply. Always check: is n even?',
      },
      {
        type: 'prior-knowledge',
        title: 'Riemann Sums Are the Foundation',
        body: 'All numerical integration methods are refinements of Riemann sums. Left Riemann sums use the left endpoint; right sums use the right; midpoint sums use the center. The trapezoidal rule averages left and right. Simpson\'s rule goes further by fitting curves. Each refinement reduces the error for smooth functions.',
      },
      {
        type: 'real-world',
        title: 'Numerical Integration in Engineering Software',
        body: 'MATLAB\'s "integral" function, Python\'s scipy.integrate.quad, and Wolfram Alpha all use adaptive numerical integration internally. They start with a coarse grid, estimate the error, and refine only where needed. The underlying method is usually Gauss-Kronrod quadrature — a sophisticated descendant of Simpson\'s rule that achieves machine precision (15-16 digits) in milliseconds.',
      },
      {
        type: 'real-world',
        title: 'Path Tracing = Monte Carlo Integration',
        body: 'Photorealistic rendering evaluates integrals of incoming light over a hemisphere. More samples reduce variance like 1/sqrt(N), so numerical integration quality directly controls image noise and render time.',
      },
      {
        type: 'misconception',
        title: 'More Points Is Not Always Better',
        body: 'In theory, increasing n always reduces the error. In practice (on a computer), round-off errors from floating-point arithmetic eventually dominate. For n beyond a few thousand, the accumulated round-off can exceed the approximation error. The optimal n balances approximation error (decreasing) against round-off error (increasing).',
      },
    ],
    visualizations: [
      {
        id: 'RiemannSum',
        title: 'Comparing Numerical Methods',
        caption: 'Compare how midpoint rectangles, trapezoids, and Simpson\'s parabolic arcs approximate the area under a curve. As n increases, all methods converge to the true integral, but Simpson\'s rule converges dramatically faster.',
      },
    ],
  },

  math: {
    prose: [
      'Setup: let $f$ be continuous on $[a,b]$, $h = (b-a)/n$, $x_i = a + ih$ for $i = 0, 1, \\ldots, n$, and $\\bar{x}_i = (x_{i-1}+x_i)/2$ for midpoints.',
      'Midpoint rule: $M_n = h\\sum_{i=1}^{n} f(\\bar{x}_i)$. Error bound: $|E_M| \\leq \\frac{(b-a)^3}{24n^2}\\max_{[a,b]}|f\'\'(x)|$. The midpoint rule is exact for polynomials of degree $\\leq 1$ (and, due to cancellation, also exact for degree 2 over symmetric intervals).',
      'Trapezoidal rule: $T_n = \\frac{h}{2}[f(x_0) + 2f(x_1) + 2f(x_2) + \\cdots + 2f(x_{n-1}) + f(x_n)]$. Error bound: $|E_T| \\leq \\frac{(b-a)^3}{12n^2}\\max_{[a,b]}|f\'\'(x)|$. Note that $|E_T| \\leq 2|E_M|$ — the midpoint rule is typically twice as accurate as the trapezoidal rule for the same $n$.',
      'Simpson\'s rule ($n$ even): $S_n = \\frac{h}{3}[f(x_0) + 4f(x_1) + 2f(x_2) + 4f(x_3) + 2f(x_4) + \\cdots + 4f(x_{n-1}) + f(x_n)]$. Error bound: $|E_S| \\leq \\frac{(b-a)^5}{180n^4}\\max_{[a,b]}|f^{(4)}(x)|$. Simpson\'s rule is exact for polynomials of degree $\\leq 3$ (the parabola fitting gives exactness for cubics as well, by a symmetry argument).',
      'Richardson extrapolation and the $S = (2M + T)/3$ identity: since $T_n$ and $M_n$ both have $O(h^2)$ errors but with different signs ($E_T \\approx ch^2$, $E_M \\approx -ch^2/2$), the combination $(2M_n + T_n)/3$ cancels the $h^2$ error term, leaving an $O(h^4)$ error — which is exactly Simpson\'s rule with $2n$ points.',
      'To determine $n$ for a desired accuracy $\\epsilon$: (1) Find $\\max|f\'\'|$ (for midpoint/trapezoidal) or $\\max|f^{(4)}|$ (for Simpson\'s). (2) Set the error bound $\\leq \\epsilon$ and solve for $n$. For Simpson\'s: $n^4 \\geq (b-a)^5 M_4 / (180\\epsilon)$ where $M_4 = \\max|f^{(4)}|$, so $n \\geq [(b-a)^5 M_4/(180\\epsilon)]^{1/4}$. Round up to the next even integer.',
    ],
    callouts: [
      {
        type: 'theorem',
        title: 'Error Bounds Summary',
        body: 'Midpoint: \\(|E_M| \\leq \\frac{(b-a)^3}{24n^2}M_2\\) where \\(M_2 = \\max|f\'\'|\\)\nTrapezoidal: \\(|E_T| \\leq \\frac{(b-a)^3}{12n^2}M_2\\)\nSimpson\'s: \\(|E_S| \\leq \\frac{(b-a)^5}{180n^4}M_4\\) where \\(M_4 = \\max|f^{(4)}|\\)',
      },
      {
        type: 'definition',
        title: 'Simpson\'s Rule Formula',
        body: '\\[S_n = \\frac{h}{3}[f(x_0)+4f(x_1)+2f(x_2)+4f(x_3)+\\cdots+4f(x_{n-1})+f(x_n)]\\]\nCoefficients: 1, 4, 2, 4, 2, ..., 4, 1. Requires \\(n\\) even.',
      },
      {
        type: 'strategy',
        title: 'Choosing n for Target Accuracy',
        body: 'For Simpson\'s rule with error \\(\\leq \\epsilon\\): \\(n \\geq \\left[\\frac{(b-a)^5 M_4}{180\\epsilon}\\right]^{1/4}\\), rounded up to the next even integer. For trapezoidal: \\(n \\geq \\left[\\frac{(b-a)^3 M_2}{12\\epsilon}\\right]^{1/2}\\).',
      },
    ],
    visualizations: [
      {
        id: 'RiemannSum',
        title: 'Interactive Numerical Integration',
        caption: 'Adjust n to see how quickly each method converges. The error display shows the actual error for each method. Notice: Simpson\'s error decreases 16× when n doubles, while the others decrease only 4×.',
      },
      {
        id: 'PythonNotebook',
        title: 'Python Lab: Implement All Three Rules & Compare',
        caption: 'Build midpoint, trapezoidal, and Simpson\'s rules from scratch, compare their accuracy, and visualize how Simpson\'s wins by orders of magnitude.',
        props: {
          initialCells: [
            {
              id: 1,
              cellTitle: 'Implement all three rules',
              prose: [
                '## The three methods',
                '- **Midpoint**: $M_n = h\\sum_{i=1}^n f(\\bar{x}_i)$',
                '- **Trapezoidal**: $T_n = \\tfrac{h}{2}[f(x_0) + 2\\sum_{i=1}^{n-1} f(x_i) + f(x_n)]$',
                '- **Simpson\'s** (n even): $S_n = \\tfrac{h}{3}[f(x_0) + 4f(x_1) + 2f(x_2) + 4f(x_3) + \\ldots + f(x_n)]$',
              ],
              instructions: 'Run this cell. Then change `f` and the limits `a`, `b` and re-run.',
              code: `import math

def midpoint(f, a, b, n):
    h = (b - a) / n
    return h * sum(f(a + (i + 0.5)*h) for i in range(n))

def trapezoid(f, a, b, n):
    h = (b - a) / n
    xs = [a + i*h for i in range(n+1)]
    weights = [1] + [2]*(n-1) + [1]
    return h/2 * sum(w * f(x) for w, x in zip(weights, xs))

def simpsons(f, a, b, n):
    if n % 2 != 0:
        n += 1   # ensure even
    h = (b - a) / n
    xs = [a + i*h for i in range(n+1)]
    weights = []
    for i in range(n+1):
        if i == 0 or i == n:  weights.append(1)
        elif i % 2 == 1:      weights.append(4)
        else:                  weights.append(2)
    return h/3 * sum(w * f(x) for w, x in zip(weights, xs))

# ── Test on ∫₀¹ e^(-x²) dx (true value ≈ 0.746824...) ──
f    = lambda x: math.exp(-x**2)
a, b = 0, 1
true = 0.7468241328124270   # high-precision value

print(f"{'n':>5}  {'Midpoint':>14}  {'Trapezoid':>14}  {'Simpson':>14}")
for n in [4, 8, 16, 32, 64]:
    m = midpoint(f, a, b, n)
    t = trapezoid(f, a, b, n)
    s = simpsons(f, a, b, n)
    print(f"{n:>5}  {m:>14.10f}  {t:>14.10f}  {s:>14.10f}")`,
              output: '', status: 'idle', figureJson: null,
            },
            {
              id: 2,
              cellTitle: 'Error vs n on a log-log scale',
              prose: [
                'On a **log-log** plot, slope = convergence rate:',
                '- Midpoint & Trapezoidal: slope ≈ **-2** (error ∝ 1/n²)',
                '- Simpson\'s: slope ≈ **-4** (error ∝ 1/n⁴)',
              ],
              code: `from opencalc import Figure
import math

def midpoint(f,a,b,n):
    h=(b-a)/n; return h*sum(f(a+(i+.5)*h) for i in range(n))
def trapezoid(f,a,b,n):
    h=(b-a)/n; xs=[a+i*h for i in range(n+1)]
    w=[1]+[2]*(n-1)+[1]; return h/2*sum(w*f(x) for w,x in zip(w,xs))
def simpsons(f,a,b,n):
    if n%2!=0: n+=1
    h=(b-a)/n; xs=[a+i*h for i in range(n+1)]
    w=[1 if i==0 or i==n else 4 if i%2==1 else 2 for i in range(n+1)]
    return h/3*sum(w*f(x) for w,x in zip(w,xs))

f    = lambda x: math.exp(-x**2)
true = 0.7468241328124270
ns   = [2,4,8,16,32,64,128]

em = [abs(midpoint(f,0,1,n)-true) for n in ns]
et = [abs(trapezoid(f,0,1,n)-true) for n in ns]
es = [abs(simpsons(f,0,1,n)-true) for n in ns]

log_n  = [math.log10(n) for n in ns]
log_em = [math.log10(e) if e>1e-16 else -16 for e in em]
log_et = [math.log10(e) if e>1e-16 else -16 for e in et]
log_es = [math.log10(e) if e>1e-16 else -16 for e in es]

fig = Figure(xmin=0.2, xmax=2.2, ymin=-15, ymax=1,
    title="Error vs n (log-log): ∫₀¹ e^(-x²) dx")
fig.grid().axes()
fig.scatter(log_n, log_em, color='blue', radius=5)
fig.scatter(log_n, log_et, color='amber', radius=5)
fig.scatter(log_n, log_es, color='green', radius=5)
for i in range(len(ns)-1):
    fig.line([log_n[i],log_em[i]],[log_n[i+1],log_em[i+1]], color='blue', width=1.5)
    fig.line([log_n[i],log_et[i]],[log_n[i+1],log_et[i+1]], color='amber', width=1.5)
    fig.line([log_n[i],log_es[i]],[log_n[i+1],log_es[i+1]], color='green', width=2)
fig.text([1.8, -1], 'Midpoint (slope≈-2)', color='blue', size=10)
fig.text([1.8, -3], 'Trapezoid (slope≈-2)', color='amber', size=10)
fig.text([1.8, -9], "Simpson's (slope≈-4)", color='green', size=10)
fig.show()`,
              output: '', status: 'idle', figureJson: null,
            },
            {
              id: 3,
              cellTitle: 'The identity: Simpson = (2×Midpoint + Trapezoid) / 3',
              prose: [
                'Richardson extrapolation tells us: since midpoint and trapezoid errors cancel in opposite directions, their weighted average eliminates the $h^2$ term entirely.',
                'This gives Simpson\'s rule **for free** with no extra function evaluations.',
              ],
              code: `import math

def midpoint(f,a,b,n):
    h=(b-a)/n; return h*sum(f(a+(i+.5)*h) for i in range(n))
def trapezoid(f,a,b,n):
    h=(b-a)/n; xs=[a+i*h for i in range(n+1)]
    w=[1]+[2]*(n-1)+[1]; return h/2*sum(w*f(x) for w,x in zip(w,xs))
def simpsons(f,a,b,n):
    if n%2!=0: n+=1
    h=(b-a)/n; xs=[a+i*h for i in range(n+1)]
    w=[1 if i==0 or i==n else 4 if i%2==1 else 2 for i in range(n+1)]
    return h/3*sum(w*f(x) for w,x in zip(w,xs))

f    = lambda x: math.exp(-x**2)
true = 0.7468241328124270

print(f"Verifying: S_2n = (2*M_n + T_n) / 3")
print()
for n in [4, 8, 16]:
    Mn  = midpoint(f, 0, 1, n)
    Tn  = trapezoid(f, 0, 1, n)
    S2n = (2*Mn + Tn) / 3
    direct_S2n = simpsons(f, 0, 1, 2*n)
    print(f"n={n:>3}: (2M+T)/3 = {S2n:.12f}  direct S_(2n) = {direct_S2n:.12f}  match={abs(S2n-direct_S2n)<1e-14}")`,
              output: '', status: 'idle', figureJson: null,
            },
            {
              id: 4,
              challengeType: 'write',
              challengeTitle: 'Your Turn: How many points for 10-digit accuracy?',
              difficulty: 'medium',
              prompt: 'Use Simpson\'s rule to approximate ∫₀¹ e^(-x²) dx to within 10^-10.\n\nStrategy: increase n (must be even) until your result agrees with true = 0.7468241328124270 to 10 decimal places.',
              hint: 'Try n = 10, 20, 50, 100. The error bound formula gives n \u2265 [(M4)/(180\u00d710^-10)]^(1/4) where M4 = max|f(4)| \u2248 12 on [0,1].',
              code: `import math

def simpsons(f,a,b,n):
    if n%2!=0: n+=1
    h=(b-a)/n; xs=[a+i*h for i in range(n+1)]
    w=[1 if i==0 or i==n else 4 if i%2==1 else 2 for i in range(n+1)]
    return h/3*sum(w*f(x) for w,x in zip(w,xs))

f    = lambda x: math.exp(-x**2)
true = 0.7468241328124270
target_err = 1e-10

# YOUR CODE: find the smallest even n that gives error < 1e-10
# Hint: try a loop over n = 10, 20, 30, ...
# for n in range(10, 200, 2):
#     result = simpsons(f, 0, 1, n)
#     error  = abs(result - true)
#     if error < target_err:
#         print(f"n = {n}: error = {error:.2e}  SUCCESS")
#         break`,
              output: '', status: 'idle', figureJson: null,
            },
          ]
        }
      },
    ],
  },

  rigor: {
    prose: [
      'The trapezoidal rule error bound is derived from Taylor expansion. On each subinterval $[x_i, x_{i+1}]$, expand $f(x)$ around the midpoint $\\bar{x}_i = (x_i+x_{i+1})/2$: $f(x) = f(\\bar{x}_i) + f\'(\\bar{x}_i)(x-\\bar{x}_i) + \\frac{1}{2}f\'\'(c_x)(x-\\bar{x}_i)^2$. The trapezoid approximation on this interval is $h[f(x_i)+f(x_{i+1})]/2$. The error on this interval is $\\int_{x_i}^{x_{i+1}}f(x)\\,dx - h[f(x_i)+f(x_{i+1})]/2 = -h^3 f\'\'(c_i)/12$ for some $c_i \\in [x_i, x_{i+1}]$. Summing over all $n$ subintervals: $E_T = -\\sum_{i=0}^{n-1} h^3 f\'\'(c_i)/12 = -nh^3 f\'\'(\\bar{c})/12 = -(b-a)h^2 f\'\'(\\bar{c})/12$, using the intermediate value theorem to replace the sum of $f\'\'(c_i)$ by $nf\'\'(\\bar{c})$.',
      'The midpoint rule error is derived similarly. The local error on $[x_i, x_{i+1}]$ is $h^3 f\'\'(c_i)/24$, giving $E_M = (b-a)h^2 f\'\'(\\bar{c})/24$. Note the OPPOSITE sign compared to the trapezoidal error — the midpoint rule overshoots where the trapezoidal undershoots (for concave-up functions), and vice versa. This is why their weighted average $(2M+T)/3$ achieves cancellation.',
      'Simpson\'s rule error requires the fourth derivative. The local error of Simpson\'s rule on $[x_{i-1}, x_{i+1}]$ (a double interval of width $2h$) is $-(2h)^5 f^{(4)}(c_i)/(2880)$. Summing over $n/2$ double intervals gives $E_S = -(b-a)h^4 f^{(4)}(\\bar{c})/180$. The key fact is that Simpson\'s rule is exact not just for quadratics but for cubics — the $f\'\'\'$ error term vanishes by symmetry of the parabolic fit. This extra order of exactness is "free" and gives Simpson\'s its remarkable efficiency.',
      'Exactness for cubics (proof sketch): on a symmetric interval $[-h, h]$, the Simpson approximation for $f(x) = x^3$ gives $(h/3)[(-h)^3 + 4(0)^3 + h^3] = (h/3)(-h^3+h^3) = 0$. The exact integral $\\int_{-h}^{h} x^3\\,dx = 0$ by symmetry. So the error is zero. Since Simpson\'s rule is exact for polynomials of degree $\\leq 2$ (by construction) and exact for degree 3 (by this symmetry argument), its leading error term involves $f^{(4)}$ rather than $f^{(3)}$.',
    ],
    callouts: [
      {
        type: 'theorem',
        title: 'Simpson\'s Rule Is Exact for Cubics',
        body: 'Even though Simpson\'s rule fits parabolas (degree 2), it integrates cubics (degree 3) exactly. This is because the cubic error term vanishes by symmetry of the fitting interval. The leading error is therefore proportional to \\(f^{(4)}\\) and \\(h^4\\), not \\(f^{(3)}\\) and \\(h^3\\).',
      },
    ],
    visualizations: [],
  },

  examples: [
    {
      id: 'ch4-012-ex1',
      title: 'Trapezoidal Rule: ∫₀¹ e^(−x²) dx with n = 4',
      problem: '\\text{Approximate } \\int_0^1 e^{-x^2}\\,dx \\text{ using the trapezoidal rule with } n = 4.',
      steps: [
        { expression: 'h = (1-0)/4 = 0.25, \\quad x_i = 0, 0.25, 0.5, 0.75, 1', annotation: 'Set up the partition.' },
        { expression: 'f(x_i): f(0)=1, \\; f(0.25)=e^{-0.0625}\\approx 0.9394, \\; f(0.5)=e^{-0.25}\\approx 0.7788', annotation: 'Evaluate f at grid points.' },
        { expression: 'f(0.75) = e^{-0.5625} \\approx 0.5698, \\quad f(1) = e^{-1} \\approx 0.3679', annotation: 'Remaining function values.' },
        { expression: 'T_4 = \\frac{0.25}{2}[f(0)+2f(0.25)+2f(0.5)+2f(0.75)+f(1)]', annotation: 'Trapezoidal formula: endpoints get weight 1, interior points get weight 2.' },
        { expression: '= 0.125[1+2(0.9394)+2(0.7788)+2(0.5698)+0.3679]', annotation: 'Substitute values.' },
        { expression: '= 0.125[1+1.8788+1.5576+1.1396+0.3679] = 0.125 \\times 5.9439 \\approx 0.7430', annotation: 'Sum and multiply.' },
      ],
      conclusion: 'T₄ ≈ 0.7430. The true value is about 0.7468, so the error is about 0.0038. Not bad for just 5 function evaluations!',
    },
    {
      id: 'ch4-012-ex2',
      title: 'Simpson\'s Rule: ∫₀¹ e^(−x²) dx with n = 4',
      problem: '\\text{Approximate } \\int_0^1 e^{-x^2}\\,dx \\text{ using Simpson\'s rule with } n = 4.',
      steps: [
        { expression: 'h = 0.25, \\text{ same grid as Example 1}', annotation: 'Same partition, same function values.' },
        { expression: 'S_4 = \\frac{h}{3}[f(x_0)+4f(x_1)+2f(x_2)+4f(x_3)+f(x_4)]', annotation: 'Simpson\'s coefficients: 1, 4, 2, 4, 1.' },
        { expression: '= \\frac{0.25}{3}[1+4(0.9394)+2(0.7788)+4(0.5698)+0.3679]', annotation: 'Substitute.' },
        { expression: '= \\frac{0.25}{3}[1+3.7576+1.5576+2.2792+0.3679]', annotation: 'Multiply coefficients.' },
        { expression: '= \\frac{0.25}{3}\\times 8.9623 = \\frac{2.2406}{3} \\approx 0.7469', annotation: 'Sum and compute.' },
      ],
      conclusion: 'S₄ ≈ 0.7469. The true value is 0.7468..., so the error is about 0.0001 — roughly 40 times more accurate than T₄ with the same data points!',
    },
    {
      id: 'ch4-012-ex3',
      title: 'From Experimental Data',
      problem: '\\text{A vehicle\'s speed (m/s) is measured every 2 seconds: } v(0)=0, v(2)=5, v(4)=9, v(6)=11, v(8)=10, v(10)=8. \\text{ Estimate distance traveled.}',
      steps: [
        { expression: 'n = 5 \\text{ subintervals}, \\; h = 2 \\text{ s}', annotation: 'Five intervals of width 2.' },
        { expression: 'T_5 = \\frac{2}{2}[0+2(5)+2(9)+2(11)+2(10)+8]', annotation: 'Trapezoidal rule (works with odd n, unlike Simpson\'s).' },
        { expression: '= 1[0+10+18+22+20+8] = 78 \\text{ m}', annotation: 'Sum up.' },
        { expression: '\\text{Note: } n=5 \\text{ is odd, so Simpson\'s rule is not directly applicable.}', annotation: 'We cannot use Simpson\'s with 5 subintervals. We could use it on the first 4 intervals (n=4) and the trapezoidal rule on the last.' },
      ],
      conclusion: 'Distance ≈ 78 m using the trapezoidal rule. With data (not a formula), the trapezoidal rule is the standard method.',
    },
    {
      id: 'ch4-012-ex4',
      title: 'Error Bound: How Many Points for 6-Digit Accuracy?',
      problem: '\\text{How large must } n \\text{ be for Simpson\'s rule to approximate } \\int_0^1 e^{-x^2}dx \\text{ with error} \\leq 10^{-6}?',
      steps: [
        { expression: 'f(x) = e^{-x^2}. \\text{ Need } \\max_{[0,1]}|f^{(4)}(x)|.', annotation: 'Simpson\'s error uses the 4th derivative.' },
        { expression: 'f\'(x) = -2xe^{-x^2},\\; f\'\'(x) = (4x^2-2)e^{-x^2}', annotation: 'Compute derivatives.' },
        { expression: 'f^{(4)}(x) = (16x^4-48x^2+12)e^{-x^2}', annotation: 'Fourth derivative (tedious but doable).' },
        { expression: '\\max_{[0,1]}|f^{(4)}(x)| \\leq 12 \\quad (\\text{occurs at } x=0: f^{(4)}(0) = 12)', annotation: 'Check: |f⁴(0)| = 12, and the function decreases as x increases. Use M₄ = 12.' },
        { expression: '\\frac{(1-0)^5 \\cdot 12}{180 n^4} \\leq 10^{-6} \\Rightarrow n^4 \\geq \\frac{12}{180 \\times 10^{-6}} = \\frac{12}{1.8\\times 10^{-4}} \\approx 66667', annotation: 'Set error bound ≤ 10⁻⁶ and solve for n.' },
        { expression: 'n \\geq 66667^{1/4} \\approx 16.1 \\Rightarrow n = 18 \\text{ (next even integer)}', annotation: 'Round up to next even n.' },
      ],
      conclusion: 'n = 18 subintervals (19 function evaluations) give 6-digit accuracy with Simpson\'s rule. The trapezoidal rule would need n ≈ 816 for the same accuracy.',
    },
    {
      id: 'ch4-012-ex5',
      title: 'Midpoint Rule: ∫₁³ 1/x dx with n = 4',
      problem: '\\text{Approximate } \\int_1^3 \\frac{1}{x}\\,dx \\text{ using the midpoint rule with } n = 4. \\text{ Compare with the exact value } \\ln 3 \\approx 1.0986.',
      steps: [
        { expression: 'h = (3-1)/4 = 0.5, \\quad \\bar{x}_i = 1.25, 1.75, 2.25, 2.75', annotation: 'Midpoints of each subinterval.' },
        { expression: 'M_4 = 0.5[f(1.25)+f(1.75)+f(2.25)+f(2.75)]', annotation: 'Midpoint rule formula.' },
        { expression: '= 0.5[0.8000+0.5714+0.4444+0.3636]', annotation: 'f(x) = 1/x.' },
        { expression: '= 0.5 \\times 2.1794 = 1.0897', annotation: 'Sum and multiply.' },
        { expression: '|E_M| = |1.0986-1.0897| = 0.0089', annotation: 'Error compared to ln 3.' },
      ],
      conclusion: 'M₄ ≈ 1.0897 with error 0.0089. The midpoint rule is slightly more accurate than the trapezoidal rule for the same n (T₄ ≈ 1.1167, error 0.0181).',
    },
  ],

  challenges: [
    {
      id: 'ch4-012-ch1',
      difficulty: 'easy',
      problem: 'Use the trapezoidal rule with n = 4 to approximate ∫₀² x² dx. Compare with the exact value 8/3.',
      hint: 'h = 0.5. Grid points: 0, 0.5, 1, 1.5, 2. Function values: 0, 0.25, 1, 2.25, 4.',
      walkthrough: [
        { expression: 'T_4 = \\frac{0.5}{2}[0+2(0.25)+2(1)+2(2.25)+4] = 0.25[0+0.5+2+4.5+4]', annotation: 'Apply trapezoidal formula.' },
        { expression: '= 0.25 \\times 11 = 2.75', annotation: 'Sum.' },
        { expression: '\\text{Exact: } \\int_0^2 x^2\\,dx = [x^3/3]_0^2 = 8/3 \\approx 2.6667', annotation: 'Compare.' },
        { expression: '\\text{Error: } |2.75-2.6667| = 0.0833', annotation: 'About 3% error.' },
      ],
      answer: 'T_4 = 2.75, \\text{ exact} = 8/3 \\approx 2.6667, \\text{ error} \\approx 0.083',
    },
    {
      id: 'ch4-012-ch2',
      difficulty: 'medium',
      problem: 'Use Simpson\'s rule with n = 2 to approximate ∫₀^π sin(x) dx. Show that the result is exact for this function. Explain why.',
      hint: 'n = 2 means 3 points: 0, π/2, π. Simpson\'s: (h/3)[f(0)+4f(π/2)+f(π)]. The exact value is 2.',
      walkthrough: [
        { expression: 'h = \\pi/2. \\; S_2 = \\frac{\\pi/2}{3}[\\sin 0+4\\sin(\\pi/2)+\\sin \\pi]', annotation: 'Three points: 0, π/2, π.' },
        { expression: '= \\frac{\\pi}{6}[0+4(1)+0] = \\frac{4\\pi}{6} = \\frac{2\\pi}{3} \\approx 2.094', annotation: 'Compute.' },
        { expression: '\\text{Exact: } \\int_0^\\pi \\sin x\\,dx = [-\\cos x]_0^\\pi = 1+1 = 2', annotation: 'The exact value.' },
        { expression: '\\text{Error: } |2.094-2| = 0.094. \\text{ NOT exact — sin is not a polynomial of degree} \\leq 3!', annotation: 'Simpson\'s is exact for cubics, but sin(x) is not a polynomial. Close but not exact.' },
      ],
      answer: 'S_2 = 2\\pi/3 \\approx 2.094. \\text{ Not exact (sin x is not a cubic polynomial). Error} \\approx 0.094.',
    },
    {
      id: 'ch4-012-ch3',
      difficulty: 'hard',
      problem: 'Prove that the trapezoidal rule is exact for linear functions f(x) = mx + b, and that Simpson\'s rule is exact for cubic polynomials f(x) = ax³ + bx² + cx + d. (For the Simpson\'s case, it suffices to show exactness for f(x) = x³ on [−h, h].)',
      hint: 'For the trapezoidal rule: compute both the exact integral and the trapezoidal approximation of mx+b over [x_i, x_{i+1}] and show they agree. For Simpson\'s on x³: compute (h/3)[f(−h)+4f(0)+f(h)] and ∫_{−h}^{h} x³ dx separately.',
      walkthrough: [
        { expression: '\\text{Trap for } f(x)=mx+b \\text{ on } [x_i, x_{i+1}]:', annotation: 'Single subinterval.' },
        { expression: '\\text{Exact: } \\int_{x_i}^{x_{i+1}}(mx+b)dx = [mx^2/2+bx]_{x_i}^{x_{i+1}} = m(x_{i+1}^2-x_i^2)/2+b\\cdot h', annotation: 'Direct integration.' },
        { expression: '\\text{Trap: } \\frac{h}{2}[f(x_i)+f(x_{i+1})] = \\frac{h}{2}[(mx_i+b)+(mx_{i+1}+b)] = \\frac{h}{2}[m(x_i+x_{i+1})+2b]', annotation: 'Trapezoidal approximation.' },
        { expression: 'm(x_{i+1}^2-x_i^2)/2 = m(x_{i+1}+x_i)(x_{i+1}-x_i)/2 = mh(x_i+x_{i+1})/2', annotation: 'Factor the difference of squares. Both expressions equal mh(x_i+x_{i+1})/2 + bh. ✓' },
        { expression: '\\text{Simpson for } f(x)=x^3 \\text{ on } [-h,h]:', annotation: 'Three points: −h, 0, h.' },
        { expression: '\\frac{h}{3}[(-h)^3+4(0)^3+h^3] = \\frac{h}{3}(-h^3+h^3) = 0', annotation: 'Simpson\'s approximation.' },
        { expression: '\\int_{-h}^{h}x^3\\,dx = 0 \\text{ (odd function on symmetric interval).}', annotation: 'Exact integral. Both are zero. ✓ Exact for cubics.' },
      ],
      answer: '\\text{Trapezoidal: exact for degree } \\leq 1. \\text{ Simpson: exact for degree } \\leq 3.',
    },
  ],

  crossRefs: [
    { lessonSlug: 'area-accumulation', label: 'Area and Accumulation', context: 'Riemann sums from Lesson 0 are the conceptual foundation of all numerical integration methods.' },
    { lessonSlug: 'indefinite-integrals', label: 'Indefinite Integrals', context: 'Numerical methods are used when the antiderivative table from Lesson 4 does not cover the integrand.' },
    { lessonSlug: 'improper-integrals', label: 'Improper Integrals', context: 'Numerical methods can approximate improper integrals by truncating the infinite domain and estimating the tail.' },
    { lessonSlug: 'applications', label: 'Applications of Integration', context: 'Many real-world applications require numerical integration because the integrands come from measured data, not formulas.' },
  ],

  checkpoints: [
    'read-intuition',
    'read-math',
    'read-rigor',
    'completed-example-1',
    'completed-example-2',
    'completed-example-3',
    'completed-example-4',
    'completed-example-5',
    'attempted-challenge-easy',
    'attempted-challenge-medium',
    'attempted-challenge-hard',
  ],

  quiz: [
    {
      id: 'num-int-q1',
      type: 'input',
      text: 'For the Trapezoidal Rule with \\(n=4\\) on \\([0,4]\\), what is \\(\\Delta x\\)?',
      answer: '1',
      hints: ['\\(\\Delta x = (b-a)/n = (4-0)/4 = 1\\).'],
      reviewSection: 'Math — Setting up numerical integration',
    },
    {
      id: 'num-int-q2',
      type: 'input',
      text: 'Apply the Trapezoidal Rule with \\(n=4\\) to approximate \\(\\int_0^4 x\\,dx\\). Use \\(\\Delta x=1\\) and nodes \\(x_0=0, x_1=1, x_2=2, x_3=3, x_4=4\\).',
      answer: '8',
      hints: ['\\(T_4 = \\frac{1}{2}[f(0)+2f(1)+2f(2)+2f(3)+f(4)] = \\frac{1}{2}[0+2+4+6+4] = \\frac{16}{2} = 8\\).', 'The Trapezoid rule is exact for linear functions.'],
      reviewSection: 'Math — Trapezoid rule',
    },
    {
      id: 'num-int-q3',
      type: 'input',
      text: 'Apply the Trapezoidal Rule with \\(n=4\\) to approximate \\(\\int_0^2 x^2\\,dx\\). \\(\\Delta x = 0.5\\). Nodes: 0, 0.5, 1, 1.5, 2. \\(f\\)-values: 0, 0.25, 1, 2.25, 4.',
      answer: '2.75',
      hints: ['\\(T_4 = \\frac{0.5}{2}[0 + 2(0.25) + 2(1) + 2(2.25) + 4] = 0.25[0+0.5+2+4.5+4] = 0.25 \\times 11 = 2.75\\).'],
      reviewSection: 'Math — Trapezoid rule application',
    },
    {
      id: 'num-int-q4',
      type: 'choice',
      text: 'Simpson\'s Rule requires that \\(n\\) is:',
      options: ['Any positive integer', 'An even positive integer', 'A multiple of 4', 'A prime number'],
      answer: 'An even positive integer',
      hints: ['Simpson\'s Rule pairs up subintervals, so \\(n\\) must be even.'],
      reviewSection: 'Math — Simpson\'s rule requirement',
    },
    {
      id: 'num-int-q5',
      type: 'input',
      text: 'Apply Simpson\'s Rule with \\(n=4\\) to approximate \\(\\int_0^2 x^2\\,dx\\). \\(\\Delta x=0.5\\). Coefficients: 1, 4, 2, 4, 1. \\(f\\)-values at nodes 0, 0.5, 1, 1.5, 2 are 0, 0.25, 1, 2.25, 4.',
      answer: '8/3',
      hints: ['\\(S_4 = \\frac{0.5}{3}[1(0)+4(0.25)+2(1)+4(2.25)+1(4)] = \\frac{1}{6}[0+1+2+9+4] = \\frac{16}{6} = \\frac{8}{3}\\).', 'This equals the exact value!'],
      reviewSection: 'Math — Simpson\'s rule',
    },
    {
      id: 'num-int-q6',
      type: 'choice',
      text: 'For a concave-up function, the Trapezoidal Rule:',
      options: [
        'Underestimates the integral',
        'Overestimates the integral',
        'Gives the exact value',
        'Gives the same result as the Midpoint Rule',
      ],
      answer: 'Overestimates the integral',
      hints: ['Trapezoids lie above a concave-up curve, so they overcount the area.'],
      reviewSection: 'Math — Error behavior of Trapezoid rule',
    },
    {
      id: 'num-int-q7',
      type: 'input',
      text: 'The Trapezoidal Rule formula is \\(T_n = \\frac{\\Delta x}{2}[f(x_0)+2f(x_1)+\\cdots+2f(x_{n-1})+f(x_n)]\\). Apply with \\(n=2\\) to approximate \\(\\int_0^2 e^x\\,dx\\). \\(\\Delta x=1\\). \\(f(0)=1, f(1)=e, f(2)=e^2\\).',
      answer: '(1 + 2*e + e^2) / 2',
      hints: ['\\(T_2 = \\frac{1}{2}[1 + 2e + e^2]\\).'],
      reviewSection: 'Math — Trapezoid rule',
    },
    {
      id: 'num-int-q8',
      type: 'input',
      text: 'For \\(n=4\\) Simpson\'s Rule on \\([a,b]\\), the sum of all coefficients in \\([1, 4, 2, 4, 1]\\) is:',
      answer: '12',
      hints: ['1 + 4 + 2 + 4 + 1 = 12.'],
      reviewSection: 'Math — Simpson\'s rule coefficients',
    },
    {
      id: 'num-int-q9',
      type: 'choice',
      text: 'Simpson\'s Rule is exact for polynomials of degree up to:',
      options: ['1', '2', '3', '4'],
      answer: '3',
      hints: ['Simpson\'s Rule uses parabolic approximation and is exact for degree ≤ 3 polynomials.'],
      reviewSection: 'Math — Accuracy of Simpson\'s rule',
    },
    {
      id: 'num-int-q10',
      type: 'input',
      text: 'Using the Midpoint Rule with \\(n=4\\) on \\([0,4]\\), \\(\\Delta x=1\\). Midpoints: 0.5, 1.5, 2.5, 3.5. Approximate \\(\\int_0^4 x\\,dx\\).',
      answer: '8',
      hints: ['\\(M_4 = 1\\cdot[0.5+1.5+2.5+3.5] = 8\\). Exact for linear functions.'],
      reviewSection: 'Math — Midpoint rule',
    },
  ],
}
