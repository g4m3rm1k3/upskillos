import rolleHorizontalUrl from '../diagrams/calc-rolle-horizontal.svg?url';
import rolleConditionsUrl from '../diagrams/calc-rolle-conditions.svg?url';
// FILE: src/content/chapter-3/02a-rolles-theorem.js
export default {
  id: "ch3-025",
  slug: "rolles-theorem",
  chapter: 3,
  order: 0,
  title: "Rolle's Theorem",
  subtitle:
    "If you start and end at the same height, there must be a horizontal tangent somewhere in between",
  tags: [
    "Rolle theorem",
    "horizontal tangent",
    "critical point",
    "existence theorem",
    "mean value theorem",
  ],

  hook: {
    question:
      "If you drive from your house to a friend's house and back home again, must there be a moment during the trip when your velocity is exactly zero? Why?",
    realWorldContext:
      "Imagine tossing a ball straight up. It leaves your hand going upward and returns to your hand going downward. At some instant in between, the ball's velocity must have been exactly zero — the peak of the trajectory. This is Rolle's Theorem in action: whenever a continuous quantity starts and ends at the same value, its rate of change must hit zero at some intermediate point. This principle underlies root-counting arguments in algebra, stability analysis in engineering, and error bounds in numerical analysis. Rolle's Theorem is also the stepping stone to the Mean Value Theorem — one of the most powerful results in all of calculus — which we prove directly from it in the Math section below.",
    previewVisualizationId: "RolleViz",
  },

  intuition: {
    blocks: [
      {
        type: 'prose',
        paragraphs: [
      "You have spent all of Chapter 2 building the derivative — limit definitions, power rule, chain rule, implicit differentiation. But so far, derivatives have been about computing. Chapter 3 is about what derivatives TELL you. We start with the simplest possible question: if a function starts and ends at the same height, what must be true between those endpoints? The answer — Rolle's Theorem — looks almost obvious when you draw a picture, but its proof requires everything you learned about continuity and differentiability in Chapters 1 and 2.",

      "**Prerequisites you need (review them now if shaky).** (1) *Continuity on a closed interval*: $f$ is continuous on $[a,b]$ if it has no breaks, jumps, or holes. (2) *Differentiability on an open interval*: the derivative $f'(x) = \\lim_{h \\to 0} \\frac{f(x+h)-f(x)}{h}$ exists at every interior point — no corners, cusps, or vertical tangents. (3) *Extreme Value Theorem (EVT)*: if $f$ is continuous on $[a,b]$, it attains both a global maximum $M$ and global minimum $m$ on $[a,b]$. This is the key engine inside the proof. (4) *Fermat's Interior Extremum Theorem*: if $f$ has a local max or min at an interior point $c$ and $f'(c)$ exists, then $f'(c) = 0$. Quick sketch of why: at a local max, the difference quotient is $\\leq 0$ from the right and $\\geq 0$ from the left, so the limit (the derivative) must be exactly 0. (5) *Secant slope* (the average rate of change): $\\frac{f(b)-f(a)}{b-a}$.",

      "**The core idea, in plain language.** Rolle's Theorem makes a beautifully simple claim: if a function starts and ends at the same height on some interval, and if the function is smooth enough (continuous on the closed interval, differentiable on the open interval), then somewhere in between there must be a point where the tangent line is perfectly horizontal — the derivative is zero at that point.",
        ],
      },
      {
        type: 'prose',
        paragraphs: [
      "Think about it graphically. You are drawing a curve that starts at $(a, f(a))$ and must end at $(b, f(b))$ where $f(a) = f(b)$. The curve must be unbroken and smooth. If the curve goes up at any point, it must eventually come back down to the same height at $b$ — meaning there is a peak somewhere with a horizontal tangent. If it goes down first, there must be a valley. If it stays perfectly flat, then $f'(c) = 0$ everywhere. No matter what, a horizontal tangent is unavoidable.",

      "**The ball-tossing example.** Let $f(t)$ be the height of a ball at time $t$. You throw it at time $a$ and catch it at time $b$ at the same height: $f(a) = f(b)$. The height function is continuous and differentiable. Therefore, there exists some time $c$ between $a$ and $b$ where $f'(c) = 0$ — the ball is momentarily stationary at its peak. You do not need to solve any equation to know this; Rolle's Theorem guarantees it purely from the boundary conditions.",

      "**Why every hypothesis is needed.** Continuity: if the function can jump, it could leap from $f(a)$ up to some value and then jump back down to $f(b)$ without ever having a horizontal tangent. Differentiability: the function $f(x) = |x|$ on $[-1, 1]$ has $f(-1) = f(1) = 1$ and is continuous, but its only candidate for a horizontal tangent is $x = 0$, where the function has a corner and is not differentiable — so Rolle's Theorem does not apply and indeed no $c$ with $f'(c) = 0$ exists. Equal endpoints: without $f(a) = f(b)$ the curve can slope straight through from one height to another, never flattening.",
        ],
      },
      { type: 'image', src: rolleHorizontalUrl, alt: 'Curve with equal endpoint heights and a horizontal tangent marked at interior point c', caption: 'Rolle\'s Theorem guarantees a c where f′(c) = 0 — the horizontal tangent is mandatory between equal endpoints.' },
      {
        type: 'prose',
        paragraphs: [
      "**Rolle's Theorem is an existence theorem.** It tells you that a point $c$ with $f'(c) = 0$ exists, but it does not tell you what $c$ is or how to find it. This is a common pattern in analysis — many of the deepest results guarantee existence without providing a formula. To actually locate $c$, you must solve $f'(x) = 0$ by other means (algebra, Newton's method, etc.).",

      "**Connection to the Mean Value Theorem.** Rolle's Theorem is actually a special case of the MVT. The MVT says: for any continuous, differentiable function on $[a, b]$, there exists $c$ with $f'(c) = \\frac{f(b) - f(a)}{b - a}$. When $f(a) = f(b)$, the right-hand side is zero, and the MVT reduces exactly to Rolle's Theorem. Historically, however, Rolle's Theorem came first, and the MVT is proved using Rolle's Theorem — the logical order is the reverse of the historical order.",

      "**Root-counting application.** One of the most elegant uses of Rolle's Theorem is proving bounds on the number of roots a function can have. If a polynomial $p(x)$ of degree $n$ had $n + 1$ roots, then between each consecutive pair Rolle's would give a root of $p'(x)$, producing $n$ roots of $p'$. But $p'$ has degree $n-1$ and can have at most $n-1$ roots — contradiction. Therefore $p(x)$ has at most $n$ roots.",
        ],
      },
      { type: 'image', src: rolleConditionsUrl, alt: 'Three panels showing all three conditions of Rolle\'s Theorem must hold', caption: 'All three conditions are required: continuity on [a,b], differentiability on (a,b), and f(a) = f(b).' },
    ],
    callouts: [
      {
        type: "prior-knowledge",
        title: "Extreme Value Theorem + Fermat — The Proof Engine",
        body: "The proof of Rolle's Theorem relies on two earlier results working together. The EVT (continuity on a closed interval → max and min exist) hands you a candidate interior point. Fermat's Interior Extremum Theorem (differentiability at that interior extremum → derivative = 0) hands you the conclusion. Neither result alone is sufficient.",
      },
      {
        type: "warning",
        title: "All Three Hypotheses Are Necessary",
        body: "Rolle's Theorem requires: (1) $f$ continuous on $[a, b]$, (2) $f$ differentiable on $(a, b)$, (3) $f(a) = f(b)$. Drop any one and the conclusion can fail. A jump discontinuity, a corner, or unequal endpoint values can each prevent the existence of a horizontal tangent.",
      },
      {
        type: "geometric",
        title: "The Mountain Pass Analogy",
        body: "Imagine hiking from a trailhead at elevation $h$ to another trailhead at the same elevation $h$, following a continuous smooth path. If you go uphill at any point, you must come back down — and at the highest point your trail is momentarily flat (horizontal tangent). If you go downhill first, the lowest point is flat. Either way, a flat point exists.",
      },
      {
        type: "tip",
        title: "Multiple Horizontal Tangents Are Fine",
        body: "Rolle's Theorem guarantees at least one $c$ with $f'(c) = 0$, but there may be many. $f(x) = \\sin(x)$ on $[0, 2\\pi]$ has $f(0) = f(2\\pi) = 0$ and two such points: $c = \\pi/2$ and $c = 3\\pi/2$. The theorem guarantees a minimum of one — finding all of them requires solving $f'(x) = 0$.",
      },
      {
        type: "history",
        title: "Michel Rolle (1652–1719)",
        body: "Ironically, Michel Rolle was a vocal critic of calculus who considered infinitesimals to be logically unsound. His theorem, published in 1691, was originally stated only for polynomials. The modern version for differentiable functions came later, after the foundations of calculus were made rigorous by Cauchy and Weierstrass.",
      },
    ],
    visualizations: [
      {
        vizId: "RolleExplorer",
        mathBridge:
          "Type any function you want — polynomial, trig, anything. Set an interval [a, b]. The explorer checks whether f(a) = f(b) (green badge = Rolle's applies, red badge = it doesn't). If the conditions are met, enter your guess for where f′(c) = 0 before hitting 'Reveal answer'. Try breaking the theorem deliberately: use f(x) = x on [0, 1] (f(0) ≠ f(1)) or f(x) = abs(x) on [-1, 1] (corner at 0 means no derivative, Rolle's still doesn't apply — but the explorer will still find the c numerically, which shows why the hypothesis matters).",
        caption:
          "Enter any f(x) and interval, guess where the horizontal tangent is, then reveal the exact answer.",
      },
    ],
  },

  applications: {
    prose: [
      "Rolle's Theorem is not a computation tool — it is a **logic tool**. You use it when you need to prove something *must* happen between two points where a function takes the same value. The theorem does three jobs: it proves a derivative must vanish somewhere, it limits how many roots a function can have, and it is the one-line proof engine behind uniqueness arguments.",

      "**When you should think 'Rolle's Theorem'.** The trigger is always the same: two distinct inputs with equal outputs. In practice this shows up as two roots \\(f(a) = 0\\) and \\(f(b) = 0\\), two endpoints with equal height \\(f(a) = f(b)\\), or algebra that forces \\(f(x_1) = f(x_2)\\). Once you see equal outputs at distinct inputs, check whether the function is continuous and differentiable on that interval — if yes, Rolle's applies.",

      "**The 4-step application workflow.** Every Rolle's argument follows the same skeleton. *Step 1*: identify the two points with equal function values — this is the trigger that tells you Rolle's is the right tool. *Step 2*: verify the three hypotheses — continuity on \\([a,b]\\), differentiability on \\((a,b)\\), and \\(f(a) = f(b)\\). For polynomials, exponentials, and trig functions (with no holes in the interval), steps 1 and 2 of the hypotheses are automatic. *Step 3*: invoke the theorem — conclude that \\(\\exists\\, c \\in (a,b)\\) with \\(f'(c) = 0\\). This is purely existential: you are not computing \\(c\\), only asserting it exists. *Step 4*: use the existence of \\(c\\) to prove the real goal — derive a contradiction, bound the number of roots, prove uniqueness, establish monotonicity, or show two functions differ by a constant. Step 4 is where the theorem actually does work; Steps 1–3 just set it up.",

      "**Pattern 1 — At most \\(n\\) real roots (the root-counting argument).** This is the most important application of Rolle's Theorem in algebra. Suppose a degree-\\(n\\) polynomial \\(p(x)\\) had \\(n+1\\) distinct roots \\(r_1 < r_2 < \\cdots < r_{n+1}\\). Between each consecutive pair \\((r_k, r_{k+1})\\), Rolle's Theorem gives a point \\(c_k\\) with \\(p'(c_k) = 0\\). That produces \\(n\\) distinct roots of \\(p'(x)\\). But \\(p'\\) has degree \\(n-1\\) and can have at most \\(n-1\\) roots — contradiction. Therefore \\(p(x)\\) has at most \\(n\\) real roots. This argument works for any differentiable function, not just polynomials.",

      "**Pattern 2 — Exactly one real root (existence + uniqueness).** Use two theorems in sequence. First, use the Intermediate Value Theorem to show *at least* one root exists (find sign change). Second, assume for contradiction that two roots \\(r_1 < r_2\\) exist. Rolle's Theorem gives \\(c \\in (r_1, r_2)\\) with \\(f'(c) = 0\\). If you can show \\(f'(x) \\neq 0\\) everywhere (for example, \\(f'(x) > 0\\) everywhere), you have a contradiction — so no second root can exist. IVT gives existence; Rolle gives uniqueness. Together: exactly one root.",

      "**Pattern 3 — Strictly increasing via positive derivative.** If \\(f'(x) > 0\\) on \\((a,b)\\), then \\(f\\) is strictly increasing on \\([a,b]\\): for any \\(x_1 < x_2\\) in \\([a,b]\\), the MVT (proved from Rolle's) gives \\(f(x_2) - f(x_1) = f'(c)(x_2 - x_1) > 0\\). This is used constantly in optimization and curve sketching to argue a function has no repeated values — and therefore at most one zero, no backtracking, etc.",

      "**Pattern 4 — Two functions with equal derivatives differ by a constant.** If \\(f'(x) = g'(x)\\) on an interval, set \\(h(x) = f(x) - g(x)\\). Then \\(h'(x) = 0\\) everywhere. By the MVT corollary (derived from Rolle's), \\(h\\) must be constant. This is the foundation of antiderivative theory: the general antiderivative of a function is *any* particular antiderivative plus an arbitrary constant \\(C\\).",

      "**Pattern 5 — Bounding oscillations.** Rolle's Theorem limits how many times a function can change direction. Each direction change requires a horizontal tangent, which is a root of \\(f'\\). Since \\(f'\\) has bounded degree (or bounded number of roots for analytic functions), the original function can only change direction a bounded number of times. This appears in numerical analysis (bounding interpolation error), stability analysis (counting oscillations of a solution), and uniqueness proofs for ODEs.",

      "**The workflow in action: \\(f(x) = x^3 - 13x^2 + 50x - 56\\) on \\([2, 7]\\).** *Step 1*: Check endpoints. \\(f(2) = 8 - 52 + 100 - 56 = 0\\) and \\(f(7) = 343 - 637 + 350 - 56 = 0\\). Equal — Rolle's applies. *Step 2*: Polynomial, so continuous and differentiable everywhere. All three hypotheses hold. *Step 3*: Rolle's guarantees \\(\\exists\\, c \\in (2,7)\\) with \\(f'(c) = 0\\). *Step 4*: Compute \\(f'(x) = 3x^2 - 26x + 50\\). Quadratic formula: \\(c = \\frac{26 \\pm \\sqrt{676 - 600}}{6} = \\frac{26 \\pm \\sqrt{76}}{6}\\). The two values are approximately \\(c \\approx 2.91\\) and \\(c \\approx 5.75\\), both inside \\((2,7)\\). Rolle's guaranteed at least one; we found two.",
    ],
    callouts: [
      {
        type: "tip",
        title: "Trigger: When to Think 'Rolle's Theorem'",
        body: "Use Rolle's whenever you see: (1) two points with equal function values (two roots, two equal endpoint heights, algebraic equality forced), (2) a need to prove a derivative must be zero somewhere, (3) a root-counting or uniqueness argument. The trigger is always equal outputs at distinct inputs.",
      },
      {
        type: "definition",
        title: "The 4-Step Application Skeleton",
        body: "Step 1 — Find the two points with \\(f(a) = f(b)\\). Step 2 — Verify continuity on \\([a,b]\\), differentiability on \\((a,b)\\), equal values. Step 3 — Invoke Rolle's: conclude \\(\\exists\\, c \\in (a,b)\\) with \\(f'(c) = 0\\). Step 4 — Use the guaranteed \\(c\\) to finish the proof: contradiction, uniqueness, monotonicity, or constant-difference argument. Steps 1–3 set up; Step 4 is where the work happens.",
      },
      {
        type: "warning",
        title: "Rolle's Gives Existence, Not Location",
        body: "Step 3 is purely existential. You conclude that \\(c\\) exists — you do NOT compute it in this step. If the problem asks you to find \\(c\\), that is a separate task: solve \\(f'(x) = 0\\) and check which solutions lie in \\((a,b)\\). Many proofs never need the actual value of \\(c\\) at all.",
      },
      {
        type: "tip",
        title: "The Test-Ready Checklist",
        body: "Before invoking Rolle's, ask: (1) Do I have two points with \\(f(a) = f(b)\\)? (2) Is \\(f\\) continuous on \\([a,b]\\)? (3) Is \\(f\\) differentiable on \\((a,b)\\)? (4) What does the existence of \\(c\\) with \\(f'(c) = 0\\) let me prove? If all four line up, Rolle's is the right tool.",
      },
    ],
  },

  math: {
    prose: [
      "**Rolle's Theorem (Formal Statement).** Let $f$ be a function satisfying: (i) $f$ is continuous on the closed interval $[a, b]$, (ii) $f$ is differentiable on the open interval $(a, b)$, and (iii) $f(a) = f(b)$. Then there exists at least one point $c \\in (a, b)$ such that $f'(c) = 0$.",

      "**Proof (every step).** By the Extreme Value Theorem — which requires continuity on a closed bounded interval — $f$ attains its absolute maximum $M$ at some point $x_M \\in [a, b]$ and its absolute minimum $m$ at some point $x_m \\in [a, b]$. Case 1: $M = m$. Then $f$ is constant on $[a, b]$, so $f'(c) = 0$ for every $c \\in (a, b)$. Done. Case 2: $M > m$. Since $f(a) = f(b)$, the two endpoints give the same function value. If $M = f(a) = f(b)$ then $m < M = f(a)$, so the minimum is attained at some interior $c \\in (a, b)$. If $m = f(a) = f(b)$ then $M > m = f(a)$, so the maximum is attained at some interior $c \\in (a, b)$. In either sub-case, $c$ is an interior local extremum. Since $f$ is differentiable at $c$, Fermat's Theorem gives $f'(c) = 0$. $\\square$",

      "**Canonical example: $f(x) = x^2$ on $[-1, 1]$.** $f$ is a polynomial — continuous and differentiable everywhere. $f(-1) = (-1)^2 = 1$ and $f(1) = 1^2 = 1$, so $f(-1) = f(1)$. By Rolle's, there exists $c \\in (-1, 1)$ with $f'(c) = 0$. Compute: $f'(x) = 2x$. Set $2c = 0 \\Rightarrow c = 0$. Check: $0 \\in (-1, 1)$. The horizontal tangent is at the vertex of the parabola.",

      "**Working example 1: $f(x) = x^3 - 4x$ on $[-2, 2]$.** Continuous and differentiable everywhere. $f(-2) = -8 + 8 = 0$ and $f(2) = 8 - 8 = 0$. Equal. $f'(x) = 3x^2 - 4$. Set $3x^2 - 4 = 0 \\Rightarrow x^2 = \\frac{4}{3} \\Rightarrow x = \\pm \\frac{2}{\\sqrt{3}} \\approx \\pm 1.155$. Both values lie in $(-2, 2)$. Rolle's guarantees at least one; we found two. (Multiple roots are allowed.)",

      "**Working example 2: $f(x) = \\sin x$ on $[0, 2\\pi]$.** $f(0) = 0$, $f(2\\pi) = 0$. $f'(x) = \\cos x = 0 \\Rightarrow x = \\frac{\\pi}{2}, \\frac{3\\pi}{2}$ (both in $(0, 2\\pi)$). Shows Rolle's works for trig functions.",

      "**Proof of the Mean Value Theorem from Rolle's.** The MVT states: if $f$ is continuous on $[a, b]$ and differentiable on $(a, b)$, then there exists $c \\in (a, b)$ with $f'(c) = \\frac{f(b) - f(a)}{b - a}$. We reduce this to Rolle's with a clever auxiliary function. Define $g(x) = f(x) - f(a) - \\frac{f(b)-f(a)}{b-a}(x - a)$. This subtracts the secant line (the straight line through $(a, f(a))$ and $(b, f(b))$) from $f(x)$. Step 1: Check $g$ satisfies Rolle's hypotheses. $g$ is continuous on $[a,b]$ and differentiable on $(a,b)$ (same as $f$). $g(a) = f(a) - f(a) - 0 = 0$ and $g(b) = f(b) - f(a) - (f(b)-f(a)) = 0$. So $g(a) = g(b)$. Step 2: Apply Rolle's to $g$: there exists $c \\in (a,b)$ with $g'(c) = 0$. Step 3: Compute $g'(x) = f'(x) - \\frac{f(b)-f(a)}{b-a}$. Step 4: $g'(c) = 0$ gives $f'(c) = \\frac{f(b)-f(a)}{b-a}$. $\\square$ The auxiliary $g(x)$ is designed so the secant term cancels exactly at both endpoints — no extra terms survive.",

      "**Canonical MVT example: $f(x) = x^2$ on $[0, 2]$.** Average slope: $\\frac{f(2)-f(0)}{2-0} = \\frac{4}{2} = 2$. By MVT, exists $c \\in (0,2)$ with $f'(c) = 2$. $f'(x) = 2x = 2 \\Rightarrow c = 1 \\in (0,2)$. The tangent at $x = 1$ is parallel to the secant from $(0,0)$ to $(2,4)$.",

      "**MVT working example 1: $f(x) = \\frac{1}{x}$ on $[1, 2]$.** Average slope: $\\frac{1/2 - 1}{1} = -\\frac{1}{2}$. $f'(x) = -\\frac{1}{x^2}$. Set $-\\frac{1}{c^2} = -\\frac{1}{2} \\Rightarrow c^2 = 2 \\Rightarrow c = \\sqrt{2} \\approx 1.414 \\in (1,2)$.",

      "**MVT working example 2: $f(x) = x^3 - 3x + 2$ on $[0, 3]$.** Average slope: $\\frac{(27-9+2)-2}{3} = \\frac{20}{3}$. $f'(x) = 3x^2 - 3$. Set $3x^2 - 3 = \\frac{20}{3}$. Multiply by 3: $9x^2 - 9 = 20$, so $x^2 = \\frac{29}{9}$, $x = \\frac{\\sqrt{29}}{3} \\approx 1.795 \\in (0,3)$ (positive root; negative discarded).",

      "**Root-counting application.** If $p(x)$ is a polynomial of degree $n$, then $p$ has at most $n$ real roots. Proof by contradiction: suppose $p$ has $n + 1$ distinct roots $r_1 < r_2 < \\cdots < r_{n+1}$. Between consecutive roots $r_k$ and $r_{k+1}$, Rolle's Theorem gives a point $c_k$ with $p'(c_k) = 0$. This produces $n$ distinct roots of $p'(x)$. But $p'(x)$ has degree $n - 1$ and can have at most $n - 1$ roots — contradiction.",

      "**Key corollaries (what builds on Rolle's and MVT).** (1) Constant functions: if $f'(x) = 0$ for all $x \\in (a,b)$, then $f$ is constant. (Apply MVT on any sub-interval; slope $= 0$ forces $f(x_2) = f(x_1)$.) (2) Functions with equal derivatives: if $f'(x) = g'(x)$ on an interval, then $f(x) = g(x) + C$. (3) Increasing/Decreasing Test: if $f'(x) > 0$ on $(a,b)$, then $f$ is strictly increasing there. These are the bridge to the First Derivative Test, the Fundamental Theorem of Calculus, and Taylor's Theorem.",
    ],
    callouts: [
      {
        type: "theorem",
        title: "Rolle's Theorem",
        body: "If $f$ is continuous on $[a, b]$, differentiable on $(a, b)$, and $f(a) = f(b)$, then there exists $c \\in (a, b)$ with $f'(c) = 0$.",
      },
      {
        type: "theorem",
        title: "Mean Value Theorem",
        body: "If $f$ is continuous on $[a, b]$ and differentiable on $(a, b)$, then there exists $c \\in (a, b)$ with $f'(c) = \\frac{f(b) - f(a)}{b - a}$. Rolle's Theorem is the special case $f(a) = f(b)$.",
      },
      {
        type: "definition",
        title: "The MVT Auxiliary Function",
        body: "Define $g(x) = f(x) - f(a) - \\frac{f(b) - f(a)}{b - a}(x - a)$. Then $g(a) = g(b) = 0$. Rolle's Theorem gives $c$ with $g'(c) = 0$, and since $g'(x) = f'(x) - \\frac{f(b)-f(a)}{b-a}$, this yields $f'(c) = \\frac{f(b)-f(a)}{b-a}$.",
      },
      {
        type: "warning",
        title: "Rolle Does Not Find the Point",
        body: "Rolle's Theorem is purely existential. It guarantees $c$ exists but gives no formula. To locate $c$, solve $f'(x) = 0$ (Rolle's) or $f'(x) = \\frac{f(b)-f(a)}{b-a}$ (MVT) explicitly.",
      },
      {
        type: "tip",
        title: "Key Corollaries to Memorize",
        body: "From MVT: (1) $f'=0$ everywhere $\\Rightarrow$ $f$ constant. (2) $f'=g'$ everywhere $\\Rightarrow$ $f - g$ is constant. (3) $f'>0$ on $(a,b)$ $\\Rightarrow$ $f$ strictly increasing. These are used in every proof in the rest of this chapter.",
      },
    ],
    visualizations: [
      {
        vizId: "SVGDiagram",
        vizProps: { type: "rolles-statement" },
        mathBridge:
          "A single-curve Rolle diagram: the endpoints have equal height, the function is smooth on [a,b], and there must be some c in between where the tangent is horizontal.",
        caption:
          "Rolle's Theorem guarantee: equal endpoint heights plus smoothness force a horizontal tangent somewhere in the interior.",
      },
      {
        vizId: "SVGDiagram",
        vizProps: { type: "rolles-mvt-proof" },
        mathBridge:
          "Left panel: f(x) with its secant line L(x) from (a,f(a)) to (b,f(b)). Right panel: g(x) = f(x) − L(x) — the function you get after subtracting the secant. Crucially, g(a) = g(b) = 0 (amber dots), so Rolle's Theorem applies to g. The green horizontal tangent at c shows g′(c) = 0, which translates directly to f′(c) = slope of the secant. That is the entire MVT proof in one picture.",
        caption:
          "The MVT auxiliary function construction: subtract the secant from f to get g with equal endpoints, then apply Rolle's to g.",
      },
      {
        id: "RolleProofViz",
        title: "Rolle’s Theorem in action",
        mathBridge:
          "Select a function with equal endpoint heights and see the guaranteed horizontal tangent(s) appear between a and b. The green flat segments mark the points c where f′(c) = 0.",
        caption:
          "Rolle’s Theorem guarantees at least one horizontal tangent between equal endpoint values.",
      },
      {
        id: "RolleGuideViz",
        title: "Rolle walkthrough problems",
        mathBridge:
          "Step through concrete Rolle examples with endpoint checks, derivative solving, and the visual discovery of c in each case.",
        caption:
          "A guided Rolle walkthrough with multiple example functions and step-by-step visual reasoning.",
      },
      {
        id: "RolleProblemStepper",
        title: "One complete Rolle problem",
        mathBridge:
          "Walk all the way through a Rolle's Theorem problem from hypothesis checks to solving f'(x)=0 and verifying the interior solutions.",
        caption:
          "A step-by-step Rolle's Theorem problem walkthrough with visual endpoint checks and derivative root confirmation.",
      },
    ],
  },

  rigor: {
    prose: [
      "**Proof of Rolle's Theorem (complete).** Assume $f$ is continuous on $[a, b]$, differentiable on $(a, b)$, and $f(a) = f(b)$. By the Extreme Value Theorem (which requires only continuity on a closed bounded interval), $f$ attains its absolute maximum $M$ at some $x_M \\in [a, b]$ and its absolute minimum $m$ at some $x_m \\in [a, b]$.",
      "If $M = m$, then $f$ is constant on $[a, b]$. Every point $c \\in (a, b)$ satisfies $f'(c) = 0$, and the theorem holds trivially.",
      "If $M \\neq m$, then at least one of $M, m$ differs from $f(a) = f(b)$. Without loss of generality, suppose $M \\neq f(a)$. Then the maximum is not attained at $a$, and since $f(a) = f(b)$, it is not attained at $b$ either. So $x_M \\in (a, b)$. Since $f$ is differentiable at $x_M$ and $x_M$ is an interior maximum, Fermat's Theorem gives $f'(x_M) = 0$. Set $c = x_M$. $\\square$",

      "**Fermat's Theorem (used above).** If $f$ has a local extremum at an interior point $c$ and $f'(c)$ exists, then $f'(c) = 0$. Proof: Suppose $c$ is a local maximum. For small $h > 0$, $f(c + h) \\leq f(c)$, so $\\frac{f(c+h) - f(c)}{h} \\leq 0$. Taking $h \\to 0^+$: $f'(c) \\leq 0$. For small $h < 0$, $f(c + h) \\leq f(c)$, but now the denominator $h$ is negative, so $\\frac{f(c+h) - f(c)}{h} \\geq 0$. Taking $h \\to 0^-$: $f'(c) \\geq 0$. Together: $f'(c) = 0$. (Symmetric argument for local minimum.) $\\square$",

      "**Why the hypotheses cannot be weakened.** (1) Continuity failure: define $f(x) = x$ for $x \\in [0, 1)$ and $f(1) = 0$. Then $f(0) = f(1) = 0$ but $f'(x) = 1 \\neq 0$ for all $x \\in (0, 1)$. The jump at $x = 1$ breaks the Extreme Value Theorem. (2) Differentiability failure: $f(x) = 1 - |x|$ on $[-1, 1]$ has $f(-1) = f(1) = 0$, is continuous, but has a corner at $x = 0$ (the maximum) where $f'$ does not exist. The derivative is $-1$ for $x > 0$ and $+1$ for $x < 0$ — never zero.",

      "**Generalized Rolle's Theorem.** If $f$ vanishes at $n + 1$ distinct points, then $f'$ vanishes at $n$ distinct points (between consecutive roots of $f$), $f''$ vanishes at $n - 1$ points, and by induction $f^{(n)}$ vanishes at least once. This is used to prove error bounds in polynomial interpolation and Taylor's Theorem with remainder — topics we reach shortly.",
    ],
    callouts: [
      {
        type: "theorem",
        title: "Fermat's Theorem (Interior Extrema)",
        body: "If $f$ has a local extremum at $c$ and $f$ is differentiable at $c$, then $f'(c) = 0$. WARNING: the converse is false. $f'(c) = 0$ does NOT imply $c$ is a local extremum — consider $f(x) = x^3$ at $c = 0$.",
      },
      {
        type: "warning",
        title: "Counterexamples When Hypotheses Fail",
        body: "Continuity dropped: $f(x) = x$ for $x \\in [0,1)$ and $f(1) = 0$. Then $f(0) = f(1) = 0$ but $f'(x) = 1 \\neq 0$. Differentiability dropped: $f(x) = 1 - |x|$ on $[-1,1]$ has $f(-1) = f(1) = 0$ but the maximum at $x = 0$ is a corner — no derivative exists there.",
      },
    ],
    visualizations: [],
  },

  examples: [
    {
      id: "ch3-025-ex1",
      title: "Verifying Rolle's Theorem for a Quadratic",
      problem:
        "\\text{Verify Rolle's Theorem for } f(x) = x^2 - 4x + 3 \\text{ on } [1, 3] \\text{ and find the value of } c.",
      steps: [
        {
          expression: "f(1) = 1 - 4 + 3 = 0, \\quad f(3) = 9 - 12 + 3 = 0",
          annotation:
            "Check that $f(a) = f(b)$. Both endpoints give 0, so condition (iii) is satisfied.",
          strategyTitle:
            "Verify Rolle's hypotheses: (1) continuous on [a,b], (2) differentiable on (a,b), (3) f(a) = f(b)",
          checkpoint:
            "All three conditions must hold. If even one fails, Rolle's Theorem does not apply — you might have no horizontal tangent.",
          hints: [
            "Level 1: Check each condition explicitly: Is f a polynomial/trig/exp function (always continuous and differentiable)? Compute f(a) and f(b) and verify they're equal.",
            "Level 2: Continuity on [a,b] requires f to be defined and have no jumps or holes. Differentiability on (a,b) rules out corners (like |x| at 0). If both hold, the function is 'smooth enough.'",
            "Level 3: The theorem guarantees existence but not uniqueness. There may be one c or many c's where f'(c) = 0. To find them, solve f'(x) = 0 on (a,b).",
          ],
        },
        {
          expression: "f(x) = x^2 - 4x + 3 \\text{ is a polynomial}",
          annotation:
            "Polynomials are continuous everywhere and differentiable everywhere. Conditions (i) and (ii) hold on any interval.",
        },
        {
          expression: "f'(x) = 2x - 4",
          annotation: "Differentiate $f(x) = x^2 - 4x + 3$.",
        },
        {
          expression: "2x - 4 = 0 \\Rightarrow x = 2",
          annotation: "Solve $f'(c) = 0$. The only solution is $c = 2$.",
          strategyTitle: "Find c: solve f'(x) = 0 on the open interval (a,b)",
          checkpoint:
            "You must verify that c lies strictly INSIDE the interval (a,b), not at the endpoints. Why does the theorem require an open interval?",
          hints: [
            "Level 1: Differentiate f, set f'(x) = 0, solve for x, then check that the solution(s) lie in (a,b).",
            "Level 2: The theorem says c exists in the OPEN interval (a,b). Endpoints are excluded because f'(a) or f'(b) might not exist (for functions differentiable only on the open interval).",
            "Level 3: If f'(x) = 0 has solutions both inside and outside (a,b), only the inside solutions are guaranteed by Rolle's Theorem. The outside solutions are unrelated to the theorem.",
          ],
        },
        {
          expression: "c = 2 \\in (1, 3) \\; \\checkmark",
          annotation:
            "Confirm that $c = 2$ lies in the open interval $(1, 3)$.",
        },
      ],
      conclusion:
        "Rolle's Theorem is verified: $c = 2$ is the point where $f'(c) = 0$. Geometrically, $f(x) = (x-1)(x-3)$ is a parabola opening upward with roots at 1 and 3, and its vertex (minimum) is at $x = 2$ — the horizontal tangent.",
    },
    {
      id: "ch3-025-ex2",
      title: "Canonical Example: Rolle's on the Parabola",
      problem:
        "\\text{Verify Rolle's Theorem for the canonical case } f(x) = x^2 \\text{ on } [-1, 1] \\text{ and find } c.",
      steps: [
        {
          expression: "f(-1) = (-1)^2 = 1, \\quad f(1) = 1^2 = 1",
          annotation: "Check condition (iii): $f(-1) = f(1) = 1$. Equal.",
          strategyTitle: "Canonical Rolle's: symmetric parabola on [-1,1]",
          checkpoint:
            "This is the textbook picture-perfect case. The endpoint height is 1 (not 0) — make sure you verify the actual computed values, not just assume.",
          hints: [
            "Evaluate f at both endpoints directly.",
            "Polynomials are always continuous and differentiable everywhere — conditions (i) and (ii) require no further work.",
          ],
        },
        {
          expression:
            "f(x) = x^2 \\text{ is a polynomial} \\Rightarrow \\text{continuous on } [-1,1], \\text{ differentiable on } (-1,1)",
          annotation: "Conditions (i) and (ii) hold automatically.",
        },
        { expression: "f'(x) = 2x", annotation: "Power rule." },
        {
          expression: "2c = 0 \\Rightarrow c = 0",
          annotation: "Set $f'(c) = 0$. The only solution is $c = 0$.",
        },
        {
          expression: "c = 0 \\in (-1, 1) \\; \\checkmark",
          annotation:
            "Check: $0$ is strictly inside $(-1, 1)$. This is the vertex of the parabola — the horizontal tangent at the bottom.",
        },
      ],
      conclusion:
        "The canonical Rolle's example. $c = 0$ is the vertex where the tangent is horizontal. Graphically: a symmetric bowl shape with equal endpoint heights, one flat point at the bottom.",
    },
    {
      id: "ch3-025-ex3",
      title: "Rolle's Theorem with a Trigonometric Function",
      problem:
        "\\text{Show that } f(x) = \\sin(x) \\text{ on } [0, \\pi] \\text{ satisfies Rolle's Theorem and find all values of } c.",
      steps: [
        {
          expression: "f(0) = \\sin(0) = 0, \\quad f(\\pi) = \\sin(\\pi) = 0",
          annotation: "Condition (iii): $f(0) = f(\\pi) = 0$.",
          strategyTitle:
            "Verify Rolle's hypotheses: (1) continuous on [a,b], (2) differentiable on (a,b), (3) f(a) = f(b)",
          checkpoint:
            "All three conditions must hold. If even one fails, Rolle's Theorem does not apply — you might have no horizontal tangent.",
          hints: [
            "Level 1: Check each condition explicitly: Is f a polynomial/trig/exp function (always continuous and differentiable)? Compute f(a) and f(b) and verify they're equal.",
            "Level 2: Continuity on [a,b] requires f to be defined and have no jumps or holes. Differentiability on (a,b) rules out corners (like |x| at 0). If both hold, the function is 'smooth enough.'",
            "Level 3: The theorem guarantees existence but not uniqueness. There may be one c or many c's where f'(c) = 0. To find them, solve f'(x) = 0 on (a,b).",
          ],
        },
        {
          expression:
            "\\sin(x) \\text{ is continuous on } [0, \\pi] \\text{ and differentiable on } (0, \\pi)",
          annotation:
            "Sine is infinitely differentiable everywhere. Conditions (i) and (ii) hold.",
        },
        { expression: "f'(x) = \\cos(x)", annotation: "Differentiate." },
        {
          expression: "\\cos(c) = 0 \\Rightarrow c = \\frac{\\pi}{2}",
          annotation:
            "Solve $f'(c) = 0$ on $(0, \\pi)$. The only solution is $c = \\pi/2$.",
          strategyTitle: "Find c: solve f'(x) = 0 on the open interval (a,b)",
          checkpoint:
            "You must verify that c lies strictly INSIDE the interval (a,b), not at the endpoints. Why does the theorem require an open interval?",
          hints: [
            "Level 1: Differentiate f, set f'(x) = 0, solve for x, then check that the solution(s) lie in (a,b).",
            "Level 2: The theorem says c exists in the OPEN interval (a,b). Endpoints are excluded because f'(a) or f'(b) might not exist (for functions differentiable only on the open interval).",
            "Level 3: If f'(x) = 0 has solutions both inside and outside (a,b), only the inside solutions are guaranteed by Rolle's Theorem. The outside solutions are unrelated to the theorem.",
          ],
        },
        {
          expression: "f(\\pi/2) = \\sin(\\pi/2) = 1 \\text{ (the maximum)}",
          annotation:
            "At $c = \\pi/2$, the function attains its maximum on $[0, \\pi]$. The horizontal tangent occurs at the peak of the sine wave.",
        },
      ],
      conclusion:
        "The unique value is $c = \\pi/2$. This is the peak of the sine arch — exactly where the sine function changes from increasing to decreasing, with a horizontal tangent at its crest.",
    },
    {
      id: "ch3-025-ex4",
      title: "Why Rolle Fails Without Differentiability",
      problem:
        "\\text{Show that } f(x) = |x| \\text{ on } [-1, 1] \\text{ does NOT satisfy the conclusion of Rolle's Theorem, and identify which hypothesis fails.}",
      steps: [
        {
          expression: "f(-1) = |-1| = 1, \\quad f(1) = |1| = 1",
          annotation:
            "Condition (iii): $f(-1) = f(1) = 1$. This condition holds.",
          strategyTitle:
            "Verify Rolle's hypotheses: (1) continuous on [a,b], (2) differentiable on (a,b), (3) f(a) = f(b)",
          checkpoint:
            "All three conditions must hold. If even one fails, Rolle's Theorem does not apply — you might have no horizontal tangent.",
          hints: [
            "Level 1: Check each condition explicitly: Is f a polynomial/trig/exp function (always continuous and differentiable)? Compute f(a) and f(b) and verify they're equal.",
            "Level 2: Continuity on [a,b] requires f to be defined and have no jumps or holes. Differentiability on (a,b) rules out corners (like |x| at 0). If both hold, the function is 'smooth enough.'",
            "Level 3: The theorem guarantees existence but not uniqueness. There may be one c or many c's where f'(c) = 0. To find them, solve f'(x) = 0 on (a,b).",
          ],
        },
        {
          expression:
            "f(x) = |x| \\text{ is continuous on } [-1, 1] \\; \\checkmark",
          annotation:
            "Condition (i): The absolute value function is continuous everywhere. This holds.",
        },
        {
          expression:
            "f'(0) \\text{ does not exist: } \\lim_{h \\to 0^+} \\frac{|h|}{h} = 1, \\quad \\lim_{h \\to 0^-} \\frac{|h|}{h} = -1",
          annotation:
            "At $x = 0$, the left and right derivatives differ. The function has a corner at the origin.",
          hints: ["What happens at the bottom of the V?"],
        },
        {
          expression:
            "f'(x) = \\begin{cases} -1 & x < 0 \\\\ +1 & x > 0 \\end{cases}",
          annotation:
            "For $x \\neq 0$, $f'(x)$ is either $-1$ or $+1$. Neither value is zero.",
          hints: ["Look at the slopes of the two branches."],
        },
        {
          expression: "\\text{No } c \\in (-1, 1) \\text{ with } f'(c) = 0",
          annotation:
            "There is no point in $(-1, 1)$ where the derivative is zero. Rolle's conclusion fails because hypothesis (ii) fails at $x = 0$.",
          hints: ["Is there anywhere with slope zero?"],
        },
      ],
      conclusion:
        "The absolute value function satisfies conditions (i) and (iii) but not (ii) — it is not differentiable at $x = 0$. This single point of non-differentiability is enough to break Rolle's Theorem.",
    },
    {
      id: "ch3-025-ex5",
      title: "Using Rolle to Prove a Polynomial Has Exactly One Real Root",
      problem:
        "\\text{Prove that } p(x) = x^3 + 3x + 1 \\text{ has exactly one real root.}",
      steps: [
        {
          expression: "p(0) = 1 > 0, \\quad p(-1) = -1 - 3 + 1 = -3 < 0",
          annotation:
            "By the Intermediate Value Theorem, since $p$ is continuous and changes sign on $[-1, 0]$, there is at least one root in $(-1, 0)$.",
          hints: ["Apply the IVT first to show a root exists."],
        },
        {
          expression: "p'(x) = 3x^2 + 3 = 3(x^2 + 1)",
          annotation: "Differentiate $p(x)$.",
          hints: ["Find the derivative."],
        },
        {
          expression: "3(x^2 + 1) > 0 \\text{ for all real } x",
          annotation:
            "Since $x^2 \\geq 0$, we have $x^2 + 1 \\geq 1 > 0$. So $p'(x) > 0$ everywhere — $p$ is strictly increasing.",
          hints: ["Can this derivative ever be zero?"],
        },
        {
          expression: "\\text{Suppose } p \\text{ had two roots } r_1 < r_2",
          annotation:
            "Assume for contradiction that $p$ has two distinct roots.",
          hints: ["Imagine two crossings."],
        },
        {
          expression:
            "\\text{Rolle's Theorem} \\Rightarrow \\exists\\, c \\in (r_1, r_2) \\text{ with } p'(c) = 0",
          annotation:
            "Rolle's Theorem would guarantee a point $c$ between the roots where $p'(c) = 0$.",
          hints: ["Link the two roots with Rolle's."],
        },
        {
          expression:
            "\\text{But } p'(x) > 0 \\text{ for all } x. \\text{ Contradiction.}",
          annotation:
            "We showed $p'(x) = 3(x^2 + 1) > 0$ everywhere, so no such $c$ can exist. The assumption of two roots is false.",
          hints: [
            "The derivative results contradict the existence of two roots.",
          ],
        },
      ],
      conclusion:
        "The polynomial $p(x) = x^3 + 3x + 1$ has exactly one real root (in $(-1, 0)$). The IVT gives existence, and Rolle's Theorem (via the contrapositive) gives uniqueness.",
    },
    {
      id: "ch3-025-ex6",
      title: "Rolle's Theorem with Multiple Interior Zeros",
      problem:
        "\\text{Find all values of } c \\text{ satisfying Rolle's Theorem for } f(x) = \\sin(2\\pi x) \\text{ on } [0, 1].",
      steps: [
        {
          expression: "f(0) = \\sin(0) = 0, \\quad f(1) = \\sin(2\\pi) = 0",
          annotation: "Condition (iii): $f(0) = f(1) = 0$.",
          hints: ["Check the full period."],
        },
        {
          expression: "f'(x) = 2\\pi\\cos(2\\pi x)",
          annotation: "Differentiate using the chain rule.",
          hints: ["Chain rule for trigonometric functions."],
        },
        {
          expression: "2\\pi\\cos(2\\pi c) = 0 \\Rightarrow \\cos(2\\pi c) = 0",
          annotation:
            "Set $f'(c) = 0$. Since $2\\pi \\neq 0$, we need $\\cos(2\\pi c) = 0$.",
          hints: ["Isolate the cosine term."],
        },
        {
          expression:
            "2\\pi c = \\frac{\\pi}{2} + n\\pi \\Rightarrow c = \\frac{1}{4} + \\frac{n}{2}",
          annotation: "Solve for $c$.",
          hints: ["Solve for x such that cos(2πx) = 0."],
        },
        {
          expression:
            "c \\in (0, 1): \\quad c = \\frac{1}{4} \\;(n=0), \\quad c = \\frac{3}{4} \\;(n=1)",
          annotation: "Keep only values in the open interval $(0, 1)$.",
          hints: ["Select values within the domain."],
        },
      ],
      conclusion:
        "There are two values: $c = 1/4$ and $c = 3/4$. Rolle's Theorem guarantees at least one, but this function — a complete period of a sine wave — has two horizontal tangents: a maximum at $x = 1/4$ and a minimum at $x = 3/4$.",
    },
    {
      id: "ch3-025-ex7",
      title: "Canonical MVT Example",
      problem:
        "\\text{Apply the Mean Value Theorem to } f(x) = x^2 \\text{ on } [0, 2] \\text{ and find the guaranteed } c.",
      steps: [
        {
          expression: "f(0) = 0, \\quad f(2) = 4",
          annotation: "Compute endpoint values.",
          hints: ["Evaluate f at both endpoints."],
        },
        {
          expression:
            "\\text{Average slope} = \\frac{f(2) - f(0)}{2 - 0} = \\frac{4 - 0}{2} = 2",
          annotation: "Compute the secant slope.",
          hints: ["The secant slope is (f(b)-f(a))/(b-a)."],
        },
        {
          expression: "f'(x) = 2x",
          annotation: "Differentiate.",
          hints: ["Power rule."],
        },
        {
          expression: "2c = 2 \\Rightarrow c = 1",
          annotation: "Set $f'(c) = $ average slope. Solve for $c$.",
          hints: ["Set the derivative equal to the secant slope."],
        },
        {
          expression: "c = 1 \\in (0, 2) \\; \\checkmark",
          annotation:
            "Check that $c$ is inside the interval. At $x=1$, the tangent slope equals 2 = the secant slope.",
        },
      ],
      conclusion:
        "The MVT guarantees $c = 1$. At this point the tangent line to $f(x) = x^2$ is parallel to the secant from $(0,0)$ to $(2,4)$. Both have slope 2.",
    },
    {
      id: "ch3-025-ex8",
      title: "MVT with a Rational Function",
      problem:
        "\\text{Apply the MVT to } f(x) = \\frac{1}{x} \\text{ on } [1, 2].",
      steps: [
        {
          expression: "f(1) = 1, \\quad f(2) = \\tfrac{1}{2}",
          annotation: "Evaluate endpoints.",
          hints: ["Plug in."],
        },
        {
          expression:
            "\\text{Average slope} = \\frac{1/2 - 1}{2 - 1} = -\\frac{1}{2}",
          annotation:
            "The secant slope is negative — $f$ is decreasing on $[1,2]$.",
          hints: ["(f(b)-f(a))/(b-a)."],
        },
        {
          expression: "f'(x) = -\\frac{1}{x^2}",
          annotation: "Differentiate using the power rule ($f(x) = x^{-1}$).",
          hints: ["Power rule: d/dx [x^{-1}] = -x^{-2}."],
        },
        {
          expression:
            "-\\frac{1}{c^2} = -\\frac{1}{2} \\Rightarrow c^2 = 2 \\Rightarrow c = \\sqrt{2}",
          annotation:
            "Set $f'(c) = $ secant slope. Take positive root since $c \\in (1,2) > 0$.",
          hints: ["Cross-multiply, then take the positive square root."],
        },
        {
          expression:
            "c = \\sqrt{2} \\approx 1.414 \\in (1, 2) \\; \\checkmark",
          annotation:
            "$\\sqrt{2} \\approx 1.414$ lies strictly between 1 and 2. MVT verified.",
        },
      ],
      conclusion:
        "The MVT guarantees $c = \\sqrt{2}$. At this point the tangent to $y = 1/x$ is parallel to the secant from $(1,1)$ to $(2,1/2)$. Both have slope $-1/2$.",
    },
  ],

  story: {
    title: 'The Ball That Must Stop',
    subtitle: 'Throw a ball straight up and catch it at the same height. At the peak its velocity was exactly zero. Here is the proof that this was never a coincidence — it was inevitable.',
    acts: [
      {
        label: 'The Scene',
        title: 'An Inevitable Pause',
        content: `You throw a ball straight up. It leaves your hand going upward, gravity slows it, it reaches a peak, then falls back. You catch it at the same height you released it.

Question: must the ball's velocity have been exactly zero at some instant?

Intuitively, yes — at the peak it is momentarily suspended. But "intuitively, yes" is not mathematics.

Let $f(t)$ be the height of the ball at time $t$. You release at time $a$, catch at time $b$, and $f(a) = f(b)$ — same height. Velocity is $f'(t)$, the derivative.

**Claim:** there exists some time $c$ strictly between $a$ and $b$ where $f'(c) = 0$.

This is **Rolle's Theorem**. Proving it requires building three precise tools from the ground up: a definition of "smooth" (continuity and differentiability), a theorem guaranteeing that maxima and minima are actually attained, and a result connecting extrema to zero derivatives. We build each one from scratch.`,
      },
      {
        label: 'Act I',
        title: 'Continuity — No Teleportation Allowed',
        content: `The first requirement is continuity — the function must have no sudden jumps or gaps.

**Formal definition:** $f$ is **continuous at $a$** if:
\\[\\lim_{x \\to a} f(x) = f(a)\\]

Three things must all hold:
1. $f(a)$ exists — the function is defined at $a$.
2. The limit $\\lim_{x \\to a} f(x)$ exists — the function approaches a single finite value as $x \\to a$.
3. The limit equals the function value — no gap between the limit and what the function actually outputs there.

**What does this mean in plain language?** No sudden jumps. No teleportation. As the input $x$ creeps toward $a$ from either side, the output $f(x)$ creeps toward $f(a)$. You can draw the graph through $(a, f(a))$ without lifting your pen.

**Continuity on a closed interval $[a, b]$** means the function is continuous at every point in the interval (using one-sided limits at the endpoints).

**Why is continuity required for Rolle's Theorem?**

Without it, a function could start at $f(a)$, jump discontinuously up to some high value, then jump back down to $f(b) = f(a)$ — all without its *slope* ever being zero. Continuity forces the function to travel smoothly between its values, preventing this kind of cheating.

**Counterexample without continuity:** define $f(x) = x$ on $[0, 1]$ except $f(0.5) = 10$. Then $f(0) = f(1) = $ their values, but the spike at $0.5$ has infinite slope on both sides. Rolle's fails.`,
      },
      {
        label: 'Act II',
        title: 'Differentiability — No Sharp Corners',
        content: `The second requirement is differentiability — the function must be smooth enough to have a well-defined slope at every interior point.

**Formal definition:** $f$ is **differentiable at $x$** if the following limit exists:
\\[f'(x) = \\lim_{h \\to 0} \\frac{f(x + h) - f(x)}{h}\\]

This limit must be the same value whether $h$ approaches 0 from the positive side or the negative side.

**What can go wrong? Corners.**

Consider $f(x) = |x|$ at $x = 0$. Compute the limit from each side:
- From the **right** ($h > 0$): $\\dfrac{|0+h| - |0|}{h} = \\dfrac{h}{h} = +1$
- From the **left** ($h < 0$): $\\dfrac{|0+h| - |0|}{h} = \\dfrac{-h}{h} = -1$

Right limit is $+1$, left limit is $-1$. They disagree — no derivative at $x = 0$.

**Why this matters for Rolle's Theorem:**

Consider $f(x) = |x|$ on $[-1, 1]$. We have $f(-1) = f(1) = 1$ — same endpoints. The function is continuous. The only candidate for a horizontal tangent is near $x = 0$, but $f'(0)$ does not exist.

Indeed: $f'(x) = -1$ for $x < 0$ and $f'(x) = +1$ for $x > 0$. There is no $c \\in (-1, 1)$ with $f'(c) = 0$.

Rolle's Theorem only requires differentiability on the **open** interval $(a, b)$ — not at the endpoints themselves. Corners at the endpoints are fine; corners inside are not.`,
      },
      {
        label: 'Act III',
        title: 'The Extreme Value Theorem — Maxima Must Be Reached',
        content: `We need to know that the function actually *achieves* its highest and lowest values — they are not just limits that the function approaches but never reaches.

**Extreme Value Theorem (EVT):** If $f$ is continuous on a closed interval $[a, b]$, then $f$ attains both its global maximum and global minimum on $[a, b]$.

That means: there exist specific points $c_{\\max}$ and $c_{\\min}$ in $[a, b]$ where $f(c_{\\max})$ equals the largest value $f$ takes and $f(c_{\\min})$ equals the smallest.

**Why is this non-trivial?**

The theorem fails on open intervals. Consider $f(x) = x$ on $(0, 1)$ — the function approaches 1 as $x \\to 1$ but never equals 1 (since $x = 1$ is not in the domain). No maximum is attained.

It also fails for discontinuous functions. A jump discontinuity allows the function to "skip over" the would-be maximum.

**The EVT relies on the completeness of the real numbers** — the fact that the real line has no gaps. This is a deep theorem; we accept it here.

**What the EVT gives us for Rolle's Theorem:**

We know $f(a) = f(b)$. The EVT guarantees the maximum and minimum are each attained at *some specific point* in $[a, b]$. We do not need to find those points — we just need to know they exist. They are our candidates for zero-derivative locations.`,
      },
      {
        label: 'Act IV',
        title: "Fermat's Theorem — Extrema Have Zero Derivatives",
        content: `The final ingredient connects interior maxima and minima to zero derivatives.

**Fermat's Interior Extremum Theorem:** If $f$ has a local maximum or local minimum at an interior point $c \\in (a, b)$, and $f'(c)$ exists, then $f'(c) = 0$.

**Proof for a local maximum:**

At a local maximum at $c$: for small $|h|$, $f(c + h) \\leq f(c)$. So the numerator of the difference quotient $f(c+h) - f(c) \\leq 0$.

Look at the sign of the difference quotient from each side:
- **From the right** ($h > 0$): numerator $\\leq 0$, denominator $> 0$. Ratio $\\leq 0$.
- **From the left** ($h < 0$): numerator $\\leq 0$, denominator $< 0$. Ratio $\\geq 0$.

Taking $h \\to 0^+$: the right-hand derivative $\\leq 0$.
Taking $h \\to 0^-$: the left-hand derivative $\\geq 0$.

Since $f'(c)$ exists, both one-sided limits must equal the same value $f'(c)$.

The only value that is simultaneously $\\leq 0$ and $\\geq 0$ is zero:
\\[f'(c) = 0\\]

An identical argument with reversed inequalities proves $f'(c) = 0$ at a local minimum.

**The key message:** at any interior point where $f$ achieves a maximum or minimum and where $f$ is differentiable, the tangent line is horizontal. The derivative is zero.`,
      },
      {
        label: 'Act V',
        title: 'Assembling the Proof',
        content: `We now have every ingredient. Here is the full proof.

**Rolle's Theorem:** If $f$ is continuous on $[a, b]$, differentiable on $(a, b)$, and $f(a) = f(b)$, then there exists $c \\in (a, b)$ with $f'(c) = 0$.

**Proof:**

*Case 1: $f$ is constant on $[a, b]$.*

Then $f'(x) = 0$ everywhere on $(a, b)$. Any $c$ in $(a, b)$ works. $\\square$

*Case 2: $f$ is not constant.*

Since $f$ is not constant, it takes at least one value different from $f(a)$ somewhere in the interval.

**Step 1 — EVT.** Since $f$ is continuous on $[a, b]$, the Extreme Value Theorem guarantees that $f$ attains its maximum $M$ at some point and its minimum $m$ at some point in $[a, b]$.

**Step 2 — Interior extremum.** Since $f$ is not constant, at least one of $M$ or $m$ differs from $f(a) = f(b)$. That extremum cannot be attained only at the endpoints (since both endpoints have value $f(a)$). Therefore it must be attained at some interior point $c \\in (a, b)$.

**Step 3 — Fermat.** Since $f$ is differentiable on $(a, b)$ and $c$ is an interior point where $f$ attains a local extremum, Fermat's theorem gives:
\\[f'(c) = 0 \\quad \\square\\]

**The logical chain:** Continuity $\\to$ EVT $\\to$ interior extremum exists. Differentiability at that point $\\to$ Fermat $\\to$ derivative is zero.

The ball at its peak: $f(a) = f(b)$ forces the maximum or minimum to be achieved at an interior point. Fermat forces the derivative to be zero there. The pause was never a coincidence — the mathematics made it inevitable.`,
      },
    ],
    resolution: `**How to apply Rolle's Theorem in four steps:**

1. **Verify continuity** on $[a, b]$ — no jumps, holes, or vertical asymptotes.
2. **Verify differentiability** on $(a, b)$ — no corners or cusps at interior points.
3. **Verify equal endpoints:** check that $f(a) = f(b)$.
4. **Conclude:** there exists $c \\in (a, b)$ with $f'(c) = 0$. To find $c$, solve $f'(x) = 0$.

**The root-counting application:** if a polynomial $p(x)$ of degree $n$ had $n + 1$ roots, Rolle's Theorem would supply $n$ roots of $p'(x)$. But $p'$ has degree $n - 1$ and can have at most $n - 1$ roots — a contradiction. Therefore any degree-$n$ polynomial has at most $n$ real roots.

**Connection to the MVT:** Rolle's Theorem is the special case of the Mean Value Theorem where $f(a) = f(b)$. Historically, Rolle came first; the MVT is proved by applying Rolle's to a cleverly tilted function. The logical dependency runs: Rolle's → MVT, even though MVT is the more general result.`,
  },

  challenges: [
    {
      id: "ch3-025-ch1",
      difficulty: "hard",
      problem:
        "Use Rolle's Theorem to prove that the equation $x^5 + 10x + 3 = 0$ has at most one real root.",
      hint: "Compute $f'(x)$ and show it is always positive. Then use Rolle's Theorem by contradiction.",
      walkthrough: [
        {
          expression: "f(x) = x^5 + 10x + 3 \\Rightarrow f'(x) = 5x^4 + 10",
          annotation: "Differentiate the polynomial.",
          hints: ["Find the derivative."],
        },
        {
          expression: "5x^4 + 10 \\geq 10 > 0 \\text{ for all } x",
          annotation:
            "Since $x^4 \\geq 0$, we have $f'(x) \\geq 10 > 0$ everywhere.",
          hints: ["Observe that the derivative is always positive."],
        },
        {
          expression:
            "\\text{If } f \\text{ had two roots } r_1 < r_2, \\text{ Rolle's gives } c \\in (r_1, r_2) \\text{ with } f'(c) = 0",
          annotation: "Apply Rolle's Theorem to the interval $[r_1, r_2]$.",
          hints: ["Connect the roots via Rolle's."],
        },
        {
          expression: "f'(c) \\geq 10 > 0 — contradiction",
          annotation: "No such $c$ exists since $f'$ is always positive.",
          hints: [
            "Contrast the theorem's requirement with the actual derivative.",
          ],
        },
      ],
      answer:
        "\\text{Since } f'(x) = 5x^4 + 10 > 0 \\text{ for all } x, \\text{ Rolle's Theorem precludes two or more roots.}",
    },
    {
      id: "ch3-025-ch2",
      difficulty: "medium",
      problem:
        "Verify Rolle's Theorem for $f(x) = x(x-2)e^x$ on $[0, 2]$ and find the value(s) of $c$.",
      hint: "Check $f(0) = f(2) = 0$. Use the product rule to find $f'(x)$ and solve $f'(c) = 0$.",
      walkthrough: [
        {
          expression:
            "f(0) = 0 \\cdot (-2) \\cdot 1 = 0, \\quad f(2) = 2 \\cdot 0 \\cdot e^2 = 0",
          annotation: "Verify $f(0) = f(2) = 0$.",
          hints: ["Plug in the endpoints."],
        },
        {
          expression:
            "f(x) = (x^2 - 2x)e^x \\Rightarrow f'(x) = (2x - 2)e^x + (x^2 - 2x)e^x = (x^2 - 2)e^x",
          annotation: "Product rule: combine $(2x-2) + (x^2 - 2x) = x^2 - 2$.",
          hints: ["Apply the product rule."],
        },
        {
          expression:
            "(c^2 - 2)e^c = 0 \\Rightarrow c^2 = 2 \\Rightarrow c = \\pm\\sqrt{2}",
          annotation: "Since $e^c > 0$ always, we need $c^2 - 2 = 0$.",
          hints: ["Solve for g'(c) = 0."],
        },
        {
          expression:
            "c = \\sqrt{2} \\approx 1.414 \\in (0, 2) \\; \\checkmark",
          annotation: "Only $c = \\sqrt{2}$ lies in $(0, 2)$.",
          hints: ["Which root is in the interval?"],
        },
      ],
      answer: "c = \\sqrt{2} \\approx 1.414",
    },
    {
      id: "ch3-025-ch3",
      difficulty: "medium",
      problem:
        "If $f$ is a polynomial of degree 4 with 4 distinct real roots, how many real roots does $f'$ have at minimum? What about $f''$?",
      hint: "Apply Rolle's Theorem between each consecutive pair of roots, then repeat for $f'$.",
      walkthrough: [
        {
          expression:
            "\\text{Let } f \\text{ have roots } r_1 < r_2 < r_3 < r_4",
          annotation: "Label the four distinct real roots in order.",
          hints: ["Plot the roots on a line."],
        },
        {
          expression:
            "\\text{Rolle's: } f' \\text{ has roots } c_1 \\in (r_1,r_2),\\; c_2 \\in (r_2,r_3),\\; c_3 \\in (r_3,r_4)",
          annotation:
            "Between each consecutive pair of roots, Rolle gives at least one root of $f'$. At least 3 roots.",
          hints: ["Apply Rolle's to each interval between roots."],
        },
        {
          expression: "f' \\text{ has degree 3, so exactly 3 real roots}",
          annotation:
            "A cubic has at most 3 roots. Combined with at least 3, $f'$ has exactly 3 real roots.",
          hints: ["Use the fundamental theorem of algebra."],
        },
        {
          expression:
            "\\text{Apply Rolle's again: } f'' \\text{ has at least 2 real roots}",
          annotation:
            "Between consecutive roots of $f'$, Rolle gives roots of $f''$. Since $f''$ has degree 2, it has exactly 2 real roots.",
          hints: ["Iterate the logic for the second derivative."],
        },
      ],
      answer:
        "f' \\text{ has at least 3 real roots (exactly 3). } f'' \\text{ has at least 2 real roots (exactly 2).}",
    },
  ],

  crossRefs: [
    {
      lessonSlug: "mean-value-theorem",
      label: "Mean Value Theorem",
      context:
        "The MVT generalizes Rolle's Theorem by dropping the requirement $f(a) = f(b)$. Rolle's Theorem is used to prove the MVT — the auxiliary function $g(x) = f(x) - L(x)$ trick reduces MVT directly to Rolle's.",
    },
    {
      lessonSlug: "curve-sketching",
      label: "Curve Sketching",
      context:
        "Rolle's Theorem explains why between consecutive zeros of $f$, the derivative $f'$ must vanish — a fact used when analyzing the shape of graphs.",
    },
    {
      lessonSlug: "optimization",
      label: "Optimization",
      context:
        "Rolle's Theorem guarantees critical points exist under the right conditions, which is foundational for optimization problems.",
    },
  ],

  spiral: {
    recoveryPoints: [
      {
        label: "Continuity (Ch. 1)",
        note: "Rolle's requires f continuous on [a,b] — a single hole or jump breaks the guarantee. The EVT (which the proof uses) also needs continuity.",
      },
      {
        label: "Differentiability (Ch. 2)",
        note: "f must be differentiable on the open interval (a,b); corners and cusps disqualify. Fermat's theorem (the other piece of the proof) requires differentiability at the extremum.",
      },
      {
        label: "Critical Points (Ch. 2)",
        note: "The guaranteed point c where f'(c)=0 is a critical point — you already know how to find these by solving f'(x)=0.",
      },
      {
        label: "Extreme Value Theorem",
        note: "The proof of Rolle's Theorem passes directly through the EVT: continuity on [a,b] → max and min exist → one must be interior → Fermat gives f'(c)=0.",
      },
    ],
    futureLinks: [
      {
        label: "Mean Value Theorem (Lesson 1)",
        note: "Rolle's Theorem IS the MVT with equal endpoints. You prove MVT from Rolle's using the auxiliary g(x)=f(x)-L(x) trick covered here.",
      },
      {
        label: "Optimization (Lesson 6)",
        note: "Every interior maximum and minimum satisfies the Rolle's-style condition f'(c)=0; this is why critical points matter for optimization.",
      },
      {
        label: "First Derivative Test",
        note: "The increasing/decreasing corollary of MVT (f'>0 → increasing) is the engine of the First Derivative Test for classifying extrema.",
      },
      {
        label: "Taylor's Theorem with Remainder",
        note: "The Generalized Rolle's Theorem (iterated to the n-th derivative) is the core of Taylor's remainder proof.",
      },
      {
        label: "Root Counting",
        note: "Rolle's Theorem proves that between any two roots of f, there must be a root of f' — limiting how many zeros a function can have (fundamental for algebra and numerical methods).",
      },
    ],
  },

  checkpoints: [
    "read-intuition",
    "read-math",
    "read-rigor",
    "completed-example-1",
    "completed-example-2",
    "completed-example-3",
    "completed-example-4",
    "completed-example-5",
    "completed-example-6",
    "completed-example-7",
    "completed-example-8",
    "attempted-challenge-hard",
    "attempted-challenge-medium-1",
    "attempted-challenge-medium-2",
  ],

  quiz: [
    {
      id: "rolle-q1",
      type: "choice",
      text: "Rolle's Theorem requires three conditions. Which of the following is NOT one of them?",
      options: [
        "$f$ is continuous on $[a,b]$",
        "$f$ is differentiable on $(a,b)$",
        "$f(a) = f(b)$",
        "$f'(a) = f'(b)$",
      ],
      answer: "$f'(a) = f'(b)$",
      hints: [
        "The three hypotheses are: continuity on $[a,b]$, differentiability on $(a,b)$, and equal endpoint values $f(a) = f(b)$.",
      ],
      reviewSection: "Math — Rolle's Theorem formal statement",
    },
    {
      id: "rolle-q2",
      type: "input",
      text: "For $f(x) = x^2 - 4x$ on $[0, 4]$: verify $f(0) = f(4)$. What is the common value?",
      answer: "0",
      hints: ["$f(0) = 0 - 0 = 0$ and $f(4) = 16 - 16 = 0$. ✓"],
      reviewSection: "Examples — Verifying Rolle's conditions",
    },
    {
      id: "rolle-q3",
      type: "input",
      text: "Continuing: $f(x) = x^2 - 4x$ on $[0,4]$, $f(0) = f(4) = 0$. Rolle's Theorem guarantees $c \\in (0,4)$ with $f'(c) = 0$. Since $f'(x) = 2x - 4$, solve $f'(c) = 0$. Find $c$.",
      answer: "2",
      hints: ["$2c - 4 = 0 \\Rightarrow c = 2$. Check: $0 < 2 < 4$. ✓"],
      reviewSection: "Examples — Finding $c$ in Rolle's Theorem",
    },
    {
      id: "rolle-q4",
      type: "choice",
      text: "Rolle's Theorem is a special case of the Mean Value Theorem where:",
      options: [
        "$f'(a) = 0$",
        "$f(a) = f(b)$, making the average rate of change $= 0$",
        "The interval $[a,b]$ has length 1",
        "$f''(c) = 0$",
      ],
      answer: "$f(a) = f(b)$, making the average rate of change $= 0$",
      hints: [
        "When $f(a) = f(b)$, the MVT slope $\\frac{f(b)-f(a)}{b-a} = 0$, so the MVT conclusion $f'(c) = 0$ reduces to Rolle's conclusion.",
      ],
      reviewSection: "Intuition — Rolle's as a special case of MVT",
    },
    {
      id: "rolle-q5",
      type: "input",
      text: "For $f(x) = \\sin x$ on $[0, \\pi]$: verify $f(0) = f(\\pi)$. Solve $f'(c) = \\cos c = 0$ to find $c \\in (0, \\pi)$.",
      answer: "pi/2",
      hints: [
        "$\\sin 0 = 0 = \\sin \\pi$. ✓ Then $\\cos c = 0$ with $c \\in (0, \\pi)$ gives $c = \\pi/2$.",
      ],
      reviewSection: "Examples — Trigonometric example",
    },
    {
      id: "rolle-q6",
      type: "choice",
      text: "Consider $f(x) = |x|$ on $[-1, 1]$. Does Rolle's Theorem apply?",
      options: [
        "Yes — $f(-1) = f(1) = 1$ and $|x|$ is continuous, so Rolle's applies",
        "No — $f$ is not differentiable at $x = 0$, so the differentiability hypothesis fails",
        "No — $f(-1) \\ne f(1)$",
        "Yes — the minimum at $x=0$ gives $f'(0) = 0$",
      ],
      answer:
        "No — $f$ is not differentiable at $x = 0$, so the differentiability hypothesis fails",
      hints: [
        "$|x|$ has a corner at $x = 0$ where it is not differentiable. The hypothesis of differentiability on $(-1,1)$ fails.",
      ],
      reviewSection: "Intuition — Why differentiability is required",
    },
    {
      id: "rolle-q7",
      type: "input",
      text: "For $f(x) = x^3 - 3x$ on $[-\\sqrt{3}, \\sqrt{3}]$: compute $f(-\\sqrt{3})$ and $f(\\sqrt{3})$. Then solve $f'(c) = 3c^2 - 3 = 0$ to find $c \\in (-\\sqrt{3}, \\sqrt{3})$. There are two values; enter the positive one.",
      answer: "1",
      hints: [
        "$f(-\\sqrt{3}) = -3\\sqrt{3}+3\\sqrt{3} = 0 = f(\\sqrt{3})$. ✓",
        "$3c^2 = 3 \\Rightarrow c = \\pm 1$. Both lie in $(-\\sqrt{3}, \\sqrt{3})$.",
      ],
      reviewSection: "Examples — Multiple $c$ values",
    },
    {
      id: "rolle-q8",
      type: "choice",
      text: "Rolle's Theorem is called an existence theorem because:",
      options: [
        "It only works for functions that exist on closed intervals",
        "It guarantees a point $c$ exists but gives no formula to find it",
        "It proves that $f$ exists everywhere",
        "It proves that $f'$ exists everywhere on $[a,b]$",
      ],
      answer:
        "It guarantees a point $c$ exists but gives no formula to find it",
      hints: ["To actually find $c$, you must solve $f'(x) = 0$ separately."],
      reviewSection: "Intuition — Rolle's as an existence theorem",
    },
    {
      id: "rolle-q9",
      type: "input",
      text: "The auxiliary function used to prove the MVT from Rolle is $g(x) = f(x) - f(a) - \\frac{f(b)-f(a)}{b-a}(x-a)$. What is $g(b)$?",
      answer: "0",
      hints: [
        "$g(b) = f(b) - f(a) - \\frac{f(b)-f(a)}{b-a}(b-a) = f(b) - f(a) - (f(b)-f(a)) = 0$.",
      ],
      reviewSection: "Math — Proof of MVT from Rolle's",
    },
    {
      id: "rolle-q10",
      type: "choice",
      text: "The proof of Rolle's Theorem uses the Extreme Value Theorem to guarantee that the max $M$ and min $m$ exist on $[a,b]$. In the case $M = m$, what can you conclude?",
      options: [
        "$f$ has a zero somewhere in $(a,b)$",
        "$f$ is constant on $[a,b]$, so $f'(c) = 0$ for every $c \\in (a,b)$",
        "$c$ must be the midpoint of $[a,b]$",
        "The theorem fails in this case",
      ],
      answer:
        "$f$ is constant on $[a,b]$, so $f'(c) = 0$ for every $c \\in (a,b)$",
      hints: [
        "If max = min, then all values of $f$ on $[a,b]$ are equal — the function is constant. The derivative of a constant is 0 everywhere.",
      ],
      reviewSection: "Math — Proof of Rolle's, Case 1",
    },
  ],
};
