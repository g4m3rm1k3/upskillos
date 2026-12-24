// Help for the problems, kept apart from problems.js. Each problem gets a ladder for when you are stuck:
//   hints[0]  a nudge: what to look at, without the method,
//   hints[1]  the method: which rule or picture to use, and the first move,
//   solution  the whole working by hand, ending in the answer.
// The learner opens them one at a time on the Problems tab. Text is Markdown with $…$ maths.
import { PHYSICS_SOLUTIONS } from './solutions-physics.js'
import { DISCRETE_SOLUTIONS } from './solutions-discrete.js'

const t = String.raw

const CORE_SOLUTIONS = {
  // 1 Numbers and tokens
  'p-binary': {
    hints: [t`Read the digits from the left, keeping a running total.`, t`Start with the first digit, 1. For each next digit: total × 2, then add the digit.`],
    solution: t`Digits 1 1 0 1 0 1, total starts at 1:

- next 1: $1 \times 2 + 1 = 3$
- next 0: $3 \times 2 + 0 = 6$
- next 1: $6 \times 2 + 1 = 13$
- next 0: $13 \times 2 + 0 = 26$
- next 1: $26 \times 2 + 1 = 53$

**53.** Check by place values: $32 + 16 + 4 + 1 = 53$.`,
  },
  'p-hex': {
    hints: [t`Same rule as binary, but "times 16" because there are 16 digits.`, t`The 2 is the running total; then 2 × 16 + (value of F).`],
    solution: t`F is 15. Start with 2, then $2 \times 16 + 15 = 32 + 15 = 47$. **47.**`,
  },
  'p-tokens': {
    hints: [t`A token is one "word": a whole number (3.5 counts as one), an operator or a bracket.`, t`Walk left to right and write each token in a list: 3.5, then *, then …`],
    solution: t`3.5 · * · ( · 20 · - · 4 · ) · ^ · 2. That is **9** tokens. "3.5" and "20" are one token each, because the tokenizer reads a whole number at once.`,
  },
  // 2 Order of operations
  'p-order-1': {
    hints: [t`Powers first, then multiplication, then addition.`, t`Work out $4^2$, multiply by 3, and only then add 2.`],
    solution: t`$4^2 = 16$, then $3 \times 16 = 48$, then $2 + 48 = 50$. **50.** (Left to right would give $5 \times 4 = 20$, then $20^2 = 400$: wrong.)`,
  },
  'p-order-2': {
    hints: [t`A tower of powers is worked from the top down.`, t`$2^{3^2}$ means $2^{(3^2)}$: do $3^2$ first.`],
    solution: t`$3^2 = 9$, so $2^9 = 512$, and $512 \div 8 = 64$. **64.** Powers group to the right, because $(2^3)^2$ could already be written $2^6$.`,
  },
  'p-order-3': {
    hints: [t`Which happens first: the minus sign or the power?`, t`The power binds tighter than the leading minus: $-2^4 = -(2^4)$.`],
    solution: t`$2^4 = 16$, then the minus: $-16$. **−16.** To raise −2 to the 4th you must write $(-2)^4 = 16$.`,
  },
  'p-order-4': {
    hints: [t`× and ÷ have the same rank. What decides the order then?`, t`Equal rank: work left to right.`],
    solution: t`$100 \div 10 = 10$, $10 \div 2 = 5$, $5 \times 5 = 25$. **25.** (Not $100 \div (10 \div 2 \times 5)$.)`,
  },
  'p-order-5': {
    hints: [t`Brackets first, then powers, then the multiplication, then the subtraction.`, t`Left part: $(2+3)^2$. Right part: $2 \times 3^2$, with the power before the ×.`],
    solution: t`$(5)^2 = 25$. $3^2 = 9$, so $2 \times 9 = 18$. $25 - 18 = 7$. **7.**`,
  },
  // 3 Names and functions
  'p-circle': {
    hints: [t`Area of a circle is $\pi r^2$.`, t`Square 2.5 first, then multiply by π ≈ 3.14159.`],
    solution: t`$r^2 = 6.25$, $A = 6.25\pi \approx 19.635$. **19.635.**`,
  },
  'p-shift': {
    hints: [t`g(4) is f of what?`, t`g(4) = f(4 + 1) = f(5). Put 5 into $x^2 - 3x$.`],
    solution: t`$g(4) = f(5) = 5^2 - 3 \cdot 5 = 25 - 15 = 10$. **10.** g is f moved one step to the left.`,
  },
  'p-trig': {
    hints: [t`On the unit circle, cos is the x of the point and sin is its y.`, t`The 30° point is $(\tfrac{\sqrt3}{2}, \tfrac12)$, the 60° point is $(\tfrac12, \tfrac{\sqrt3}{2})$.`],
    solution: t`$\sin 30° = \tfrac12$ (the y of the 30° point) and $\cos 60° = \tfrac12$ (the x of the 60° point). Sum: **1.** They are equal because 30° and 60° are mirror images in the line y = x, which swaps x and y.`,
  },
  'p-sqrt2': {
    hints: [t`Do two rounds by hand: 2, then 2/2 + 1/2, then …`, t`If the value stops changing, it satisfies $x = x/2 + 1/x$. Solve that.`],
    solution: t`Rounds: $2 \to 1.5 \to 1.41\overline{6} \to 1.414215\ldots \to 1.41421356\ldots$

When it stops changing, $x = \tfrac{x}{2} + \tfrac1x$, so $\tfrac{x}{2} = \tfrac1x$ and $x^2 = 2$. It settles on $\sqrt2 \approx$ **1.414214**.`,
  },
  'p-interest': {
    hints: [t`5% a year paid monthly is 0.05/12 per month, over 120 months.`, t`Type the formula as written: 1000(1 + 0.05/12)^120. The calculator does the power.`],
    solution: t`Monthly growth factor $1 + 0.05/12 = 1.0041\overline{6}$. Raised to the 120th power it is about 1.647009. Times 1000: **1647.01** dollars. (Yearly instead of monthly would give $1000 \cdot 1.05^{10} = 1628.89$: monthly compounding earns about 18 dollars more.)`,
  },
  // 4 The plane on a screen
  'p-col': {
    hints: [t`How far along the window, as a fraction, is x = 0?`, t`Fraction = (x − xmin) / (xmax − xmin). Multiply by the width.`],
    solution: t`$\dfrac{0 - (-4)}{12 - (-4)} = \dfrac{4}{16} = \dfrac14$. A quarter of 800 pixels is **200**.`,
  },
  'p-ppu': {
    hints: [t`How many units wide is the window?`, t`800 pixels share 16 units.`],
    solution: t`The window is $12 - (-4) = 16$ units wide. $800 / 16 =$ **50** pixels per unit.`,
  },
  'p-row': {
    hints: [t`Screen rows count from the top down, but y grows upward.`, t`Rows = (ymax − y) / (ymax − ymin) × height.`],
    solution: t`$\dfrac{8 - 3}{8 - (-2)} \times 500 = \dfrac{5}{10} \times 500 =$ **250**. y = 3 is exactly halfway, so row 250 of 500.`,
  },
  'p-nice': {
    hints: [t`niceStep first takes a tenth of the range.`, t`raw = 3.7; power = 10^floor(log10 3.7) = 1; leftover = 3.7. Is it ≤ 1, ≤ 2 or ≤ 5?`],
    solution: t`raw = 37/10 = 3.7. power = 1 (3.7 is between 1 and 10). leftover 3.7 is not ≤ 2 but is ≤ 5, so the step is 5 × 1 = **5**.`,
  },
  'p-count': {
    hints: [t`The range is 0.55 − (−0.25) = 0.8. Find niceStep(0.8).`, t`raw = 0.08, power = 0.01, leftover = 8, so the step is 10 × 0.01 = 0.1. Now list the multiples of 0.1 in the window.`],
    solution: t`Step 0.1. Multiples of 0.1 from −0.25 to 0.55: −0.2, −0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5. **8** ticks.`,
  },
  // 5 Drawing functions
  'p-min': {
    hints: [t`On the Graphs page, hover along the curve right of 0: where does y stop falling?`, t`Zoom in round the low point until the x of the bottom reads the same to 2 decimals.`],
    solution: t`The bottom of the dip on the right is at **x = 2** (y = −2). Module 10 gives the exact reason: the slope $\tfrac{3x^2}{8} - \tfrac32$ is 0 when $x^2 = 4$.`,
  },
  'p-cross': {
    hints: [t`They cross where $x^2/4 - \cos x = 0$. Try x = 1 and x = 1.5.`, t`At 1 the difference is −0.29, at 1.5 it is +0.49: the crossing is between. Zoom there.`],
    solution: t`$x = 1$: $0.25 - 0.540 < 0$. $x = 1.5$: $0.5625 - 0.071 > 0$. Zooming in on the crossing between them gives **x ≈ 1.20**.`,
  },
  'p-count-cross': {
    hints: [t`sin x never goes above 1. Where is the line 0.3x above 1?`, t`Count crossings for x between 0 and 10/3, then use that both graphs are odd (symmetric through the origin).`],
    solution: t`Beyond x = 10/3 the line is above 1, so no crossings there. Between 0 and 10/3: x = 0, and one more where the line comes back down to meet the sine hump (near 2.36). Both are odd functions, so −2.36 is a crossing too. **3.**`,
  },
  'p-cross-2': {
    hints: [t`It is the crossing past the top of the sine hump.`, t`Check signs of sin x − 0.3x at 2 (+0.31) and 2.5 (−0.15), then zoom between.`],
    solution: t`sin(2.36) ≈ 0.7044 and 0.3 × 2.36 = 0.708, nearly equal. Zooming gives **x ≈ 2.36**.`,
  },
  'p-asym': {
    hints: [t`A fraction blows up where its bottom is 0.`, t`Solve $x^2 - 4 = 0$.`],
    solution: t`$x^2 = 4$, so $x = \pm 2$. The positive one is **2**.`,
  },
  // 6 Roots and slopes
  'p-diff': {
    hints: [t`First differences: subtract each value from the next.`, t`1, 4, 11, 22, 37 give 3, 7, 11, 15. Now do the same to those.`],
    solution: t`First differences 3, 7, 11, 15. Second differences 4, 4, 4: constant **4**, the mark of a quadratic. (It is $2x^2 + x + 1$; the second difference is twice the $x^2$ coefficient.)`,
  },
  'p-root-cubic': {
    hints: [t`Try x = 2 and x = 3 in $x^3 - 2x - 5$.`, t`f(2) = −1 and f(3) = 16: a root is between. Bisect: try the midpoint and keep the half where the sign changes.`],
    solution: t`f(2) = −1, f(3) = 16. Midpoint 2.5: f = 5.625 > 0, keep [2, 2.5]. 2.25: f = 1.89 > 0, keep [2, 2.25]. 2.125: f = 0.35 > 0, keep [2, 2.125]. 2.0625: f = −0.35 < 0, keep [2.0625, 2.125]. Each halving gains a binary digit; bisect does the next 20: **2.094551**.`,
  },
  'p-halvings': {
    hints: [t`After n halvings the width is $1/2^n$.`, t`Find the first n with $2^n > 1000$.`],
    solution: t`$2^9 = 512$ (too small), $2^{10} = 1024$. **10** halvings: width $1/1024 < 0.001$.`,
  },
  'p-roots-count': {
    hints: [t`sin x = 0.1x. Where is the line above 1 or below −1?`, t`Count on 0 < x ≤ 10 hump by hump, then use symmetry, and do not forget x = 0.`],
    solution: t`For $0 < x < \pi$ the hump crosses the line once (near 2.85). On $(\pi, 2\pi)$ sine is negative, the line positive: none. On $(2\pi, 3\pi)$ the hump reaches 1 above the line (0.79 at its top) so crosses it twice. From $3\pi$ to 10 sine is negative: none. That is 3 for x > 0, 3 for x < 0 by symmetry, plus x = 0: **7**.`,
  },
  'p-slope': {
    hints: [t`Average rate of change = change in y ÷ change in x.`, t`$(3^3 - 1^3)/(3 - 1)$.`],
    solution: t`$\dfrac{27 - 1}{2} =$ **13**. The slope at 2 itself is 12 ($3x^2$): the average over [1, 3] is a bit more, because the curve bends upward.`,
  },
  'p-deriv-exp': {
    hints: [t`Estimate with a small step: $(e^{1.001} - e^1)/0.001$.`, t`Compare the slope you get with the value of e itself.`],
    solution: t`$(e^{1.001} - e)/0.001 = e \cdot (e^{0.001} - 1)/0.001 \approx e \times 1.0005$. The slope at 1 is $e \approx$ **2.71828**: $e^x$ is its own slope everywhere.`,
  },
  'p-tangent': {
    hints: [t`The tangent at 9 goes through (9, 3). What is its slope?`, t`Slope of √x is $1/(2\sqrt x)$, so 1/6 at 9. Move 0.3 along it.`],
    solution: t`Tangent: $y = 3 + \tfrac16(x - 9)$. At 9.3: $3 + 0.3/6 = 3 + 0.05 =$ **3.05**. (True value 3.04959: the tangent is a little high because √x bends down.)`,
  },
  'p-newton-steps': {
    hints: [t`Put x = 2 into the formula.`, t`$x^2 - 5 = -1$ and $2x = 4$.`],
    solution: t`$2 - \dfrac{-1}{4} = 2 + 0.25 =$ **2.25**. (Next step gives 2.2361, already √5 to 4 decimals.)`,
  },
  'p-meet': {
    hints: [t`They meet where $e^x + x - 3 = 0$. Try x = 0 and x = 1.`, t`h(0) = −2, h(1) = 0.718. Newton from 1: $x - h(x)/h'(x)$ with $h'(x) = e^x + 1$.`],
    solution: t`From 1: $1 - 0.718/3.718 = 0.8069$. h(0.8069) = 0.0479, h′ = 3.241, so $0.8069 - 0.0148 = 0.7921$. **x ≈ 0.7921.**`,
  },
  // 7 Limits and continuity
  'p-lim-sin3x': {
    hints: [t`You know $\sin u / u \to 1$ as $u \to 0$.`, t`Multiply and divide by 3, and let u = 3x.`],
    solution: t`$\dfrac{\sin 3x}{x} = 3 \cdot \dfrac{\sin 3x}{3x}$. As $x \to 0$, $u = 3x \to 0$ and $\sin u / u \to 1$. Limit $3 \times 1 =$ **3**.`,
  },
  'p-lim-cubic': {
    hints: [t`At x = 1 you get 0/0: cancel the common factor.`, t`Use the given factoring and cancel x − 1.`],
    solution: t`$\dfrac{(x-1)(x^2+x+1)}{x-1} = x^2 + x + 1$ for $x \ne 1$. At 1: $1 + 1 + 1 =$ **3**.`,
  },
  'p-lim-hole': {
    hints: [t`Factor the top. Which factor cancels with the bottom?`, t`$x^2 + x - 6 = (x + 3)(x - 2)$.`],
    solution: t`After cancelling $x - 2$ the graph is the line $y = x + 3$ with x = 2 missing. The hole is at height $2 + 3 =$ **5**.`,
  },
  'p-lim-inf': {
    hints: [t`For huge x, the +1 and −3 hardly matter.`, t`Divide top and bottom by x.`],
    solution: t`$\dfrac{2 + 1/x}{5 - 3/x} \to \dfrac{2}{5} =$ **0.4**.`,
  },
  'p-lim-exp': {
    hints: [t`Put in x = 0.1, 0.01, 0.001.`, t`Watch what the values approach.`],
    solution: t`x = 0.1: 1.0517. x = 0.01: 1.0050. x = 0.001: 1.0005. They approach **1**: the slope of $e^x$ at 0 is exactly 1, which is how e is chosen.`,
  },
  'p-delta': {
    hints: [t`$|3x - 3| < 0.1$ means $|x - 1| < ?$`, t`The largest δ is 0.1/3. The search tries δ = 1, 0.5, 0.25, … and accepts the first that works.`],
    solution: t`$|3x - 3| = 3|x - 1| < 0.1$ needs $|x - 1| < 1/30 \approx 0.0333$. Halving from 1: 1, 0.5, 0.25, 0.125, 0.0625, 0.03125. The first below 0.0333 is **0.03125**.`,
  },
  // 8 The shape of a graph
  'p-box': {
    hints: [t`Base side after cutting: 20 − 2x. Height: x.`, t`$V(x) = x(20 - 2x)^2$. Differentiate with the product and chain rules, and factor out $(20 - 2x)$.`],
    solution: t`$V' = (20-2x)^2 + x \cdot 2(20-2x)(-2) = (20-2x)(20 - 2x - 4x) = (20-2x)(20-6x)$.
Zero at x = 10 (no box) or $x = 10/3$.
$V(10/3) = \tfrac{10}{3} \cdot \left(\tfrac{40}{3}\right)^2 = \tfrac{16000}{27} \approx$ **592.59** cm³.`,
  },
  'p-can': {
    hints: [t`Differentiate A(r) term by term. $2000/r = 2000 r^{-1}$.`, t`$A'(r) = 4\pi r - 2000/r^2$. Set it to 0 and solve for $r^3$.`],
    solution: t`$4\pi r = 2000/r^2 \Rightarrow r^3 = \dfrac{500}{\pi} \approx 159.15 \Rightarrow r \approx$ **5.419** cm. (Then the height is $1000/(\pi r^2) \approx 10.84 = 2r$: the best can is as tall as it is wide.)`,
  },
  'p-inflect': {
    hints: [t`Inflection: where f″ changes sign.`, t`$f'(x) = 4x^3 - 12x$, $f''(x) = 12x^2 - 12$.`],
    solution: t`$12x^2 - 12 = 0 \Rightarrow x = \pm1$. f″ is positive outside [−1, 1] and negative inside, so it changes sign at both. **2.**`,
  },
  'p-mvt': {
    hints: [t`Chord slope: (√4 − √0)/(4 − 0).`, t`Set the slope of √x, $1/(2\sqrt c)$, equal to 1/2.`],
    solution: t`Chord slope $2/4 = 1/2$. $\dfrac{1}{2\sqrt c} = \dfrac12 \Rightarrow \sqrt c = 1 \Rightarrow c =$ **1**.`,
  },
  'p-lhopital': {
    hints: [t`At 0 it is 0/0. Differentiate top and bottom separately.`, t`After one round: $\sin x / (2x)$, still 0/0. Do it again.`],
    solution: t`$\dfrac{1 - \cos x}{x^2} \to \dfrac{\sin x}{2x} \to \dfrac{\cos x}{2}$. At 0: **1/2**. (So near 0, $\cos x \approx 1 - x^2/2$.)`,
  },
  // 9 Areas under curves
  'p-mid-4': {
    hints: [t`Each strip: width × height at its midpoint.`, t`Heights $0.5^3$ and $1.5^3$, width 1.`],
    solution: t`$0.125 + 3.375 =$ **3.5**. (The exact area is 4; two strips is coarse.)`,
  },
  'p-trap-err': {
    hints: [t`The trapezoid error shrinks like $1/n^2$.`, t`4 times the strips divides the error by $4^2$.`],
    solution: t`$0.008 / 16 =$ **0.0005**.`,
  },
  'p-distance': {
    hints: [t`Distance is the area under the speed graph.`, t`An antiderivative of $3t^2$ is $t^3$.`],
    solution: t`$\int_0^4 3t^2\,dt = \left[t^3\right]_0^4 = 64 - 0 =$ **64** m. (Simpson is exact here, even with 2 strips, because it fits parabolas and integrates cubics exactly.)`,
  },
  'p-sin-area': {
    hints: [t`Area = F(π) − F(0).`, t`cos π = −1, cos 0 = 1.`],
    solution: t`$(-\cos\pi) - (-\cos 0) = 1 + 1 =$ **2**.`,
  },
  'p-normal': {
    hints: [t`This has no elementary antiderivative: it is done numerically.`, t`Type the given simpson line in the console, or remember the "68–95–99.7" rule.`],
    solution: t`Simpson with 100 strips gives **0.6827**: about 68% of a normal distribution lies within one standard deviation of the mean.`,
  },
  'p-between': {
    hints: [t`They cross where $x^2 = 2x$.`, t`Cross at 0 and 2. Between them 2x is on top: integrate $2x - x^2$.`],
    solution: t`$x^2 - 2x = x(x - 2) = 0 \Rightarrow x = 0, 2$. $\int_0^2 (2x - x^2)\,dx = \left[x^2 - \tfrac{x^3}{3}\right]_0^2 = 4 - \tfrac83 = \tfrac43 \approx$ **1.333**.`,
  },
  'p-ftc': {
    hints: [t`How fast does the area grow when x moves a little?`, t`Fundamental theorem: A′(x) = f(x).`],
    solution: t`Moving x by a tiny h adds a strip about f(x) tall and h wide, so $A'(x) = f(x)$. $A'(2) = 2^2 + 1 =$ **5**.`,
  },
  // 10 Exact derivatives
  'p-d-poly': {
    hints: [t`Power rule: $x^n \to n x^{n-1}$, term by term.`, t`Derivative $12x^2 - 2$. Put in x = 1.`],
    solution: t`$\dfrac{d}{dx}(4x^3 - 2x) = 12x^2 - 2$. At 1: $12 - 2 =$ **10**.`,
  },
  'p-d-product': {
    hints: [t`Product rule: $(uv)' = u'v + uv'$.`, t`$u = x^2$, $v = e^x$: $u' = 2x$, $v' = e^x$.`],
    solution: t`$(x^2 e^x)' = 2x e^x + x^2 e^x = e^x(2x + x^2)$. At 1: $e(2 + 1) = 3e \approx$ **8.1548**.`,
  },
  'p-d-quotient': {
    hints: [t`Quotient rule: $(u/v)' = (u'v - uv')/v^2$.`, t`$u = x$, $v = x^2 + 1$: $u' = 1$, $v' = 2x$.`],
    solution: t`$\dfrac{(x^2+1) - x \cdot 2x}{(x^2+1)^2} = \dfrac{1 - x^2}{(x^2+1)^2}$. At 0: $1/1 =$ **1**.`,
  },
  'p-d-chain': {
    hints: [t`Outer function √u, inner u = 1 + x².`, t`Chain rule: $\dfrac{1}{2\sqrt u} \cdot u'$ with $u' = 2x$.`],
    solution: t`$\dfrac{2x}{2\sqrt{1+x^2}} = \dfrac{x}{\sqrt{1+x^2}}$. At $\sqrt3$: $\dfrac{\sqrt3}{\sqrt4} = \dfrac{\sqrt3}{2} \approx$ **0.866**.`,
  },
  'p-d-tangent': {
    hints: [t`Point (1, 1); slope $3x^2$ at 1.`, t`Tangent: $y = 1 + 3(x - 1)$. Set y = 0.`],
    solution: t`Slope 3. $0 = 1 + 3(x - 1) \Rightarrow 3x = 2 \Rightarrow x = \tfrac23 \approx$ **0.667**. (This is one step of Newton's method for $x^3 = 0$ from 1.)`,
  },
  'p-d-turn': {
    hints: [t`Turning points: derivative 0.`, t`$3x^2 - 12 = 0$.`],
    solution: t`$x^2 = 4 \Rightarrow x = \pm2$. With x > 0: **2** (a local minimum, y = −16).`,
  },
  // 11 Curves beyond y = f(x)
  'p-param-circle': {
    hints: [t`cos(π/2) and sin(π/2)?`, t`cos(π/2) = 0, sin(π/2) = 1.`],
    solution: t`$x = 2 + 3 \cdot 0 = 2$, $y = -1 + 3 \cdot 1 = 2$. The point is (2, 2): **y = 2**, the top of the circle.`,
  },
  'p-polar-x': {
    hints: [t`$x = r\cos\theta$.`, t`2π/3 is 120°. Its cos is −1/2.`],
    solution: t`$x = 4\cos(120°) = 4 \cdot (-\tfrac12) =$ **−2**. (y = $4 \cdot \tfrac{\sqrt3}{2} = 2\sqrt3$.)`,
  },
  'p-polar-r': {
    hints: [t`Pythagoras.`, t`$r = \sqrt{x^2 + y^2}$.`],
    solution: t`$\sqrt{25 + 144} = \sqrt{169} =$ **13**.`,
  },
  'p-rose': {
    hints: [t`Plot r = cos(2θ) in your head or on the Graphs page: how many petals?`, t`r = cos(nθ) has n petals for odd n and 2n petals for even n.`],
    solution: t`n = 4 is even, so **8** petals. (For odd n, the negative-r half retraces the same petals, so only n show.)`,
  },
  'p-interp': {
    hints: [t`F drops from 1.5 to −0.5, a fall of 2. What fraction of the fall reaches 0?`, t`Fraction 1.5/2 of the way from x = 2 to x = 3.`],
    solution: t`$x = 2 + \dfrac{1.5}{1.5 - (-0.5)} \cdot 1 = 2 + 0.75 =$ **2.75**.`,
  },
  'p-ellipse-sign': {
    hints: [t`F(x, y) = x²/9 + y²/4 − 1. Put in (2, 1).`, t`Negative F means inside (the left side is less than 1).`],
    solution: t`$\tfrac49 + \tfrac14 - 1 = 0.4444 + 0.25 - 1 \approx$ **−0.3056**. Negative: the point is **inside** the ellipse.`,
  },
  // 12 Implicit differentiation and related rates
  'p-ellipse': {
    hints: [t`Differentiate both sides with respect to x; y is a function of x.`, t`The derivative of $4y^2$ is $8y\,y'$ (chain rule).`],
    solution: t`$2x + 8y\,y' = 0 \Rightarrow y' = -\dfrac{x}{4y}$. At (2, 1): $-\tfrac{2}{4} =$ **−0.5**.`,
  },
  'p-folium': {
    hints: [t`Differentiate: $3x^2 + 3y^2 y' = 6y + 6x y'$ (product rule on 6xy).`, t`Collect the y′ terms on one side: $y'(3y^2 - 6x) = 6y - 3x^2$.`],
    solution: t`$y' = \dfrac{2y - x^2}{y^2 - 2x}$. At $(4/3, 8/3)$: top $\tfrac{16}{3} - \tfrac{16}{9} = \tfrac{32}{9}$, bottom $\tfrac{64}{9} - \tfrac{24}{9} = \tfrac{40}{9}$. $y' = \tfrac{32}{40} =$ **0.8**.`,
  },
  'p-ladder': {
    hints: [t`$x^2 + y^2 = 100$ holds at every moment. Differentiate with respect to time.`, t`$2x\,\dot x + 2y\,\dot y = 0$. Put in x = 6, y = 8, ẋ = 1.`],
    solution: t`$\dot y = -\dfrac{x \dot x}{y} = -\dfrac{6 \cdot 1}{8} =$ **−0.75** m/s: the top slides down at 0.75 m/s.`,
  },
  'p-balloon': {
    hints: [t`Differentiate V with respect to time: chain rule on $r^3$.`, t`$\dot V = 4\pi r^2 \dot r$.`],
    solution: t`$\dot V = 4\pi \cdot 100 \cdot 0.5 = 200\pi \approx$ **628.3** cm³/s. ($4\pi r^2$ is the surface area: the new volume is a thin shell.)`,
  },
  // 13 Antiderivatives: integrating exactly
  'p-int-poly': {
    hints: [t`Reverse the power rule on each term: $x^n \to x^{n+1}/(n+1)$.`, t`$F(x) = x^4 - 3x^2 + x$. Work out F(2) and F(1) separately.`],
    solution: t`$F(2) = 16 - 12 + 2 = 6$. $F(1) = 1 - 3 + 1 = -1$. $F(2) - F(1) = 6 - (-1) =$ **7**.`,
  },
  'p-int-sub': {
    hints: [t`The top, x, is half the derivative of the bottom.`, t`$u = x^2 + 4$, $du = 2x\,dx$, so $x\,dx = \tfrac12 du$. Change the limits too: x = 0 gives u = 4, x = 2 gives u = 8.`],
    solution: t`$\int_0^2 \dfrac{x}{x^2+4}dx = \tfrac12 \int_4^8 \dfrac{du}{u} = \tfrac12(\ln 8 - \ln 4) = \tfrac12 \ln 2 \approx$ **0.3466**.`,
  },
  'p-int-parts': {
    hints: [t`Parts: $\int u\,dv = uv - \int v\,du$. Pick u so that du is simpler.`, t`u = x (du = dx), dv = $e^x dx$ (v = $e^x$).`],
    solution: t`$\int_0^1 x e^x dx = \left[x e^x\right]_0^1 - \int_0^1 e^x dx = e - (e - 1) =$ **1**.`,
  },
  'p-int-ln': {
    hints: [t`ln x has no obvious antiderivative, but its derivative 1/x is simple.`, t`u = ln x, du = dx/x; dv = dx, v = x. Then $\int \ln x\,dx = x\ln x - \int 1\,dx$.`],
    solution: t`$\int \ln x\,dx = x \ln x - x$. At e: $e - e = 0$. At 1: $0 - 1 = -1$. Area $0 - (-1) =$ **1**.`,
  },
  'p-int-sin': {
    hints: [t`An antiderivative of sin(2x) needs a factor 1/2 (chain rule backwards).`, t`$F(x) = -\tfrac12\cos 2x$. Put in π/2 and 0.`],
    solution: t`$F(\pi/2) = -\tfrac12\cos\pi = \tfrac12$. $F(0) = -\tfrac12$. Area $\tfrac12 + \tfrac12 =$ **1**.`,
  },
  // 14 Improper integrals and applications
  'p-improper-p': {
    hints: [t`Integrate to a finite b first, then let b grow.`, t`$\int_1^b x^{-3}dx = \left[-\tfrac{1}{2x^2}\right]_1^b$.`],
    solution: t`$= \tfrac12 - \tfrac{1}{2b^2} \to \tfrac12$ as $b \to \infty$. **0.5.** (p = 3 > 1, so it converges, as the p-test says.)`,
  },
  'p-neile': {
    hints: [t`Arc length is $\int \sqrt{1 + (y')^2}\,dx$. What is $(y')^2$?`, t`$y' = \tfrac32 x^{1/2}$, so $1 + (y')^2 = 1 + \tfrac94 x$. With $u = 1 + \tfrac94 x$, $dx = \tfrac49 du$.`],
    solution: t`$L = \tfrac49\int \sqrt u\,du = \tfrac49 \cdot \tfrac23 u^{3/2} = \tfrac{8}{27}u^{3/2}$, with u from 3.25 (x = 1) to 10 (x = 4).
$\tfrac{8}{27}(31.623 - 5.859) = \tfrac{8}{27} \times 25.764 \approx$ **7.634**.`,
  },
  'p-bowl': {
    hints: [t`Each slice is a disc of radius $y = x^2$ and thickness dx.`, t`$V = \int_0^2 \pi (x^2)^2 dx = \pi\int_0^2 x^4 dx$.`],
    solution: t`$\pi \left[\tfrac{x^5}{5}\right]_0^2 = \tfrac{32\pi}{5} \approx$ **20.106**.`,
  },
  'p-spring': {
    hints: [t`Work = force × distance, but the force grows: integrate it.`, t`$W = \int_{0.2}^{0.5} 50x\,dx = [25x^2]_{0.2}^{0.5}$.`],
    solution: t`$25(0.25 - 0.04) = 25 \times 0.21 =$ **5.25** J.`,
  },
  'p-semicircle': {
    hints: [t`Work out the top and the bottom of ȳ separately.`, t`Top: $\int_{-1}^1 \tfrac12(1 - x^2)dx$. Bottom: the area of a half disc, π/2.`],
    solution: t`Top: $\tfrac12\left[x - \tfrac{x^3}{3}\right]_{-1}^{1} = \tfrac12 \cdot \tfrac43 = \tfrac23$. $\bar y = \dfrac{2/3}{\pi/2} = \dfrac{4}{3\pi} \approx$ **0.4244**.`,
  },
  // 15 Calculus on parametric and polar curves
  'p-param-slope': {
    hints: [t`dy/dx = (dy/dt) ÷ (dx/dt).`, t`dx/dt = $3t^2 - 3$, dy/dt = 2t. Put in t = 2.`],
    solution: t`dx/dt = 9, dy/dt = 4, so dy/dx = 4/9 ≈ **0.4444**.`,
  },
  'p-astroid': {
    hints: [t`Length = ∫ speed dt. Do one arc, t from 0 to π/2, where sin and cos are positive.`, t`$\int_0^{\pi/2} 3\sin t\cos t\,dt$: let u = sin t.`],
    solution: t`$\int_0^{\pi/2} 3\sin t\cos t\,dt = \tfrac32\left[\sin^2 t\right]_0^{\pi/2} = \tfrac32$. Four arcs: **6**.`,
  },
  'p-rose-area': {
    hints: [t`Polar area is $\tfrac12\int r^2\,d\theta$.`, t`$\tfrac12\int_0^\pi \sin^2 3\theta\,d\theta$. Over whole periods, $\sin^2$ averages 1/2.`],
    solution: t`$\int_0^\pi \sin^2 3\theta\,d\theta = \tfrac{\pi}{2}$ (average ½ times length π). Area $\tfrac12 \cdot \tfrac{\pi}{2} = \tfrac{\pi}{4} \approx$ **0.7854**.`,
  },
  'p-loop-area': {
    hints: [t`Surveyor's formula: $A = \tfrac12\int (x\,y' - y\,x')\,dt$.`, t`$x' = -4\sin t$, $y' = 1.5\cos t$. Multiply out $x y' - y x'$.`],
    solution: t`$x y' - y x' = 6\cos^2 t + 6\sin^2 t = 6$. $A = \tfrac12 \cdot 6 \cdot 2\pi = 6\pi \approx$ **18.85**, which is $\pi a b$ with a = 4, b = 1.5.`,
  },
  // 16 Sequences and series
  'p-geo-decimal': {
    hints: [t`0.4545… = 0.45 + 0.0045 + 0.000045 + …`, t`First term 0.45, ratio 0.01. Sum = a/(1 − r).`],
    solution: t`$\dfrac{0.45}{1 - 0.01} = \dfrac{0.45}{0.99} = \dfrac{5}{11} \approx$ **0.4545**.`,
  },
  'p-telescope': {
    hints: [t`Write out the first few terms of the split form.`, t`$(1 - \tfrac12) + (\tfrac12 - \tfrac13) + \ldots$: what survives?`],
    solution: t`Everything cancels except the first and last pieces: $S_{99} = 1 - \tfrac{1}{100} =$ **0.99**.`,
  },
  'p-harmonic-terms': {
    hints: [t`Solve $\ln n + 0.5772 = 5$ for n.`, t`$\ln n = 4.4228$, so $n = e^{4.4228}$.`],
    solution: t`$e^{4.4228} \approx 83.3$, so about 83. A finer estimate, $H_n \approx \ln n + 0.5772 + \tfrac{1}{2n}$, gives $H_{82} \approx 4.990$ and $H_{83} \approx 5.002$. The first n is **83**.`,
  },
  'p-alt-terms': {
    hints: [t`For an alternating series with shrinking terms, the error is at most the first term left out.`, t`After n terms the first left out is $1/(n+1)^2$. Make it < 0.0001.`],
    solution: t`$(n+1)^2 > 10000 \Rightarrow n + 1 > 100 \Rightarrow n \ge$ **100** terms. (At n = 99 the bound is exactly 0.0001, not below it.)`,
  },
  // 17 Power series and Taylor polynomials
  'p-radius': {
    hints: [t`Ratio test: look at |next term ÷ term|.`, t`$\left|\dfrac{x^{k+1}/5^{k+1}}{x^k/5^k}\right| = \dfrac{|x|}{5}$.`],
    solution: t`It converges when $|x|/5 < 1$, that is $|x| < 5$. Radius **5**.`,
  },
  'p-cos-coeff': {
    hints: [t`Coefficient of $x^k$ is $f^{(k)}(0)/k!$.`, t`cos → −sin → −cos → sin → cos. At 0 the fourth derivative is 1.`],
    solution: t`$f^{(4)}(0) = \cos 0 = 1$, so the coefficient is $1/4! = 1/24 \approx$ **0.04167**.`,
  },
  'p-sqrt-approx': {
    hints: [t`Put x = 10, so x − 9 = 1.`, t`$3 + \tfrac16 - \tfrac{1}{216}$.`],
    solution: t`$3 + 0.166667 - 0.004630 =$ **3.16204**. (True √10 = 3.16228.)`,
  },
  'p-lagrange': {
    hints: [t`Lagrange bound: $M|x - a|^{n+1}/(n+1)!$.`, t`n = 4, a = 0, x = 0.5, M = 2: $2 \cdot 0.5^5 / 5!$.`],
    solution: t`$0.5^5 = 0.03125$, $5! = 120$. $2 \times 0.03125 / 120 \approx$ **0.000521**.`,
  },
  // 18 Vectors and linear combinations
  'p-vec-angle': {
    hints: [t`$\cos\theta = \dfrac{u \cdot v}{|u||v|}$. Start with the dot product.`, t`$2 \cdot 1 + 2 \cdot (-2) + 1 \cdot 2$.`],
    solution: t`The dot product is $2 - 4 + 2 = 0$, so cos θ = 0: the vectors are perpendicular, **90°**. (No lengths needed.)`,
  },
  'p-vec-proj': {
    hints: [t`Length of the projection onto a unit vector is the dot product with it.`, t`(1, 0) already has length 1. Dot it with (6, 8).`],
    solution: t`$(6, 8) \cdot (1, 0) = 6$. **6** N acts along the ground (the other 8 N lifts).`,
  },
  'p-vec-area': {
    hints: [t`Edges from (1, 1): to (5, 2) and to (2, 4).`, t`Edges (4, 1) and (1, 3). Parallelogram area $|4 \cdot 3 - 1 \cdot 1|$.`],
    solution: t`$|12 - 1| = 11$ for the parallelogram, half for the triangle: **5.5**.`,
  },
  'p-vec-coords': {
    hints: [t`Match x parts and y parts: a − b = 1 and 2a + b = 8.`, t`Add the two equations to remove b.`],
    solution: t`Adding: 3a = 9, a = 3. Then b = a − 1 = **2**. Check: 3(1, 2) + 2(−1, 1) = (1, 8).`,
  },
  // 19 Matrices as transformations
  'p-reflect': {
    hints: [t`Reflecting in y = x swaps the coordinates. Where do (1, 0) and (0, 1) go?`, t`(1, 0) → (0, 1) and (0, 1) → (1, 0): those are the columns.`],
    solution: t`Matrix [[0, 1], [1, 0]]. Applied to (3, −2): (0·3 + 1·(−2), 1·3 + 0·(−2)) = (−2, 3). First entry **−2**.`,
  },
  'p-compose': {
    hints: [t`Entry (row i, column j) of AB = row i of A · column j of B.`, t`Row 1 of A is (1, 2); column 1 of B is (3, 1).`],
    solution: t`$1 \cdot 3 + 2 \cdot 1 =$ **5**. (All of AB: [[5, 2], [1, 1]].)`,
  },
  'p-rot-twice': {
    hints: [t`Three 60° turns make one 180° turn.`, t`A half turn sends (x, y) to (−x, −y).`],
    solution: t`(1, 0) → (−1, 0). x entry **−1**.`,
  },
  'p-not-commute': {
    hints: [t`shear(1) = [[1, 1], [0, 1]], stretch(2, 3) = [[2, 0], [0, 3]].`, t`Top-right entry = row 1 of the left matrix · column 2 of the right.`],
    solution: t`shear·stretch: (1, 1)·(0, 3) = 3. stretch·shear: (2, 0)·(1, 1) = 2. Difference **1**: the order matters.`,
  },
  // 20 Solving systems: elimination
  'p-sys-2': {
    hints: [t`Make the x coefficients match, then subtract.`, t`Multiply the second equation by 3: 3x − 3y = −3. Subtract it from the first.`],
    solution: t`$(3x + 2y) - (3x - 3y) = 12 - (-3) \Rightarrow 5y = 15 \Rightarrow y =$ **3**, and x = y − 1 = 2.`,
  },
  'p-sys-3': {
    hints: [t`Unknowns a, c, s. People: a + c + s = 28. Money: 10a + 4c + 6s = 184. Children: c = 2s.`, t`Replace c by 2s: a + 3s = 28 and 10a + 14s = 184.`],
    solution: t`a = 28 − 3s, so $280 - 30s + 14s = 184 \Rightarrow 16s = 96 \Rightarrow s = 6$, c = 12, a = **10** adults. Check: 100 + 48 + 36 = 184.`,
  },
  'p-rank': {
    hints: [t`Rank = number of non-zero rows after elimination.`, t`Row 2 − 2·row 1, and row 3 − row 1.`],
    solution: t`Row 2 becomes all zeros. Row 3 becomes (0, −2, −2, −4), not a multiple of row 1. Two non-zero rows: rank **2**.`,
  },
  'p-nullity': {
    hints: [t`Rank–nullity: rank + nullity = number of columns.`, t`7 columns, rank 3.`],
    solution: t`$7 - 3 =$ **4** basis vectors: one for each free variable.`,
  },
  // 21 Determinants and inverses
  'p-det3': {
    hints: [t`Along row 1: $a_{11}C_{11} + a_{12}C_{12} + a_{13}C_{13}$, signs + − +.`, t`The 0 entry kills the third term. Minors: delete row 1 and that entry's column.`],
    solution: t`$2 \cdot \det[[3, 2], [1, 4]] - (-1) \cdot \det[[1, 2], [0, 4]] = 2(12 - 2) + (4 - 0) = 20 + 4 =$ **24**.`,
  },
  'p-area-image': {
    hints: [t`A matrix multiplies every area by |det|.`, t`The triangle's area is 1/2. det = 3·2 − 1·1.`],
    solution: t`det = 5, so the new area is $5 \times \tfrac12 =$ **2.5**.`,
  },
  'p-inverse2': {
    hints: [t`$[[a, b], [c, d]]^{-1} = \dfrac{1}{ad - bc}[[d, -b], [-c, a]]$.`, t`ad − bc = 24 − 14 = 10.`],
    solution: t`Inverse $= \tfrac{1}{10}[[6, -7], [-2, 4]]$. Top-left $6/10 =$ **0.6**.`,
  },
  'p-det-k': {
    hints: [t`Singular means det = 0.`, t`det = 1·4 − k·k.`],
    solution: t`$4 - k^2 = 0 \Rightarrow k = \pm 2$. Positive: **k = 2**. Then the rows (1, 2) and (2, 4) are parallel.`,
  },
  // 22 Orthogonality and least squares
  'p-gs': {
    hints: [t`$q_1 = (1, 1, 0)/\sqrt2$. Remove from (1, 0, 1) its part along $q_1$.`, t`$(1, 0, 1) \cdot q_1 = 1/\sqrt2$, so subtract $\tfrac{1}{\sqrt2} q_1 = (\tfrac12, \tfrac12, 0)$.`],
    solution: t`$v = (\tfrac12, -\tfrac12, 1)$, length $\sqrt{\tfrac14 + \tfrac14 + 1} = \sqrt{1.5}$. $q_2 = v/\sqrt{1.5}$; last entry $1/\sqrt{1.5} \approx$ **0.8165**.`,
  },
  'p-ls-line': {
    hints: [t`x̄ = 2.5, ȳ = 4. Work with deviations from the means.`, t`x deviations −1.5, −0.5, 0.5, 1.5; y deviations −2, −1, 1, 2. Sxy = sum of products, Sxx = sum of squares of x deviations.`],
    solution: t`Sxy = 3 + 0.5 + 0.5 + 3 = 7. Sxx = 2.25 + 0.25 + 0.25 + 2.25 = 5. m = 7/5 = **1.4**, c = 4 − 1.4 × 2.5 = 0.5.`,
  },
  'p-ls-normal': {
    hints: [t`A is the column (1, 1), b = (2, 4).`, t`AᵀA = 1 + 1 = 2. Aᵀb = 2 + 4 = 6.`],
    solution: t`2x = 6, x = **3**: the least-squares answer to "x = 2 and x = 4" is their mean.`,
  },
  'p-ls-parabola': {
    hints: [t`Shift time to s = t − 1.5, so the s values −1.5, −0.5, 0.5, 1.5 are symmetric. The $t^2$ coefficient does not change.`, t`Fit h = A + Bs + Cs². With symmetric s, Σs = Σs³ = 0, so the normal equations for A and C separate: 4A + 5C = Σh and 5A + 10.25C = Σs²h.`],
    solution: t`Σh = −5.3, Σs²h = 2.25(1) + 0.25(5.9) + 0.25(1.2) + 2.25(−13.4) = −26.125.
From the first equation A = (−5.3 − 5C)/4. Into the second: $-6.625 - 6.25C + 10.25C = -26.125$, so $4C = -19.5$, c = C = **−4.875** ≈ −g/2.`,
  },
  // 23 Eigenvalues and eigenvectors
  'p-eig-2x2': {
    hints: [t`Trace = 5 + 2. Determinant = 5·2 − 2·2.`, t`Solve $\lambda^2 - 7\lambda + 6 = 0$ by factoring.`],
    solution: t`$(\lambda - 1)(\lambda - 6) = 0$, so λ = 1 or 6. Larger: **6**.`,
  },
  'p-eigvec': {
    hints: [t`A − 6I = [[−1, 2], [2, −4]].`, t`The first row says −v₁ + 2v₂ = 0. Put v₂ = 1.`],
    solution: t`v₁ = 2v₂ = **2**, so v = (2, 1). Check: A(2, 1) = (12, 6) = 6(2, 1).`,
  },
  'p-fib-power': {
    hints: [t`φ = (1 + √5)/2 ≈ 1.618034. Build $\varphi^{20}$ by squaring.`, t`φ² ≈ 2.618, φ⁴ ≈ 6.854, φ⁸ ≈ 46.98, φ¹⁶ ≈ 2207.0; then φ²⁰ = φ¹⁶ · φ⁴.`],
    solution: t`$\varphi^{20} \approx 2207.0 \times 6.854 \approx 15127$. Divide by √5 ≈ 2.23607: about 6765.0. **6765.**`,
  },
  'p-sv': {
    hints: [t`AᵀA: entry (i, j) is column i of A · column j of A.`, t`Columns (2, −1) and (2, 1). AᵀA = [[5, 3], [3, 5]].`],
    solution: t`Trace 10, det 25 − 9 = 16: $\lambda^2 - 10\lambda + 16 = (\lambda - 2)(\lambda - 8)$. Largest singular value $\sqrt8 = 2\sqrt2 \approx$ **2.828**.`,
  },
  // 24 Points in space
  'p-3d-dist': {
    hints: [t`First the distance across the floor to (2, 3, 0).`, t`Floor: $\sqrt{4 + 9} = \sqrt{13}$. Then up 6: Pythagoras again.`],
    solution: t`$\sqrt{13 + 36} = \sqrt{49} =$ **7**. In one go: $\sqrt{x^2 + y^2 + z^2}$.`,
  },
  'p-rot-quarter': {
    hints: [t`Rotation by a: $(x\cos a - y\sin a,\ x\sin a + y\cos a)$.`, t`cos(π/2) = 0, sin(π/2) = 1.`],
    solution: t`New x = $3 \cdot 0 - 1 \cdot 1 =$ **−1**, new y = 3. A quarter turn sends (x, y) to (−y, x).`,
  },
  'p-rotz': {
    hints: [t`Spinning about the z-axis leaves z alone and rotates (x, y) = (1, 1).`, t`cos 45° = sin 45° = $\tfrac{\sqrt2}{2}$.`],
    solution: t`New y = $1 \cdot \tfrac{\sqrt2}{2} + 1 \cdot \tfrac{\sqrt2}{2} = \sqrt2 \approx$ **1.414** (new x = 0, z stays 4). The floor point (1, 1) at 45° swings onto the y-axis.`,
  },
  'p-order': {
    hints: [t`Turn first: rotate (x, y) = (0, 1) by π/2 about z.`, t`That gives (−1, 0, 0). The tilt then turns (y, z) = (0, 0), which stays put.`],
    solution: t`After the turn: (−1, 0, 0). The tilt changes only y and z, both 0. x = **−1**.`,
  },
  'p-pixel': {
    hints: [t`With no rotation, screen up is z, and depth is y.`, t`Row = height/2 − z × scale.`],
    solution: t`$200 - (-1)(50) = 200 + 50 =$ **250**: below the centre, because z is negative.`,
  },
  'p-persp': {
    hints: [t`The shrink factor is d/(d + depth).`, t`8/(8 + 24).`],
    solution: t`$8/32 =$ **0.25**: four times as far from the eye, a quarter the size.`,
  },
  // 25 Surfaces
  'p-faces': {
    hints: [t`10 gaps each way means 11 points each way.`, t`One face per little square between points.`],
    solution: t`$10 \times 10 =$ **100** faces.`,
  },
  'p-cross-area': {
    hints: [t`$u \times v = (u_2v_3 - u_3v_2,\ u_3v_1 - u_1v_3,\ u_1v_2 - u_2v_1)$.`, t`u = (2, 1, 0), v = (0, 1, 3).`],
    solution: t`$u \times v = (3 - 0,\ 0 - 6,\ 2 - 0) = (3, -6, 2)$. Length $\sqrt{9 + 36 + 4} = \sqrt{49} =$ **7**.`,
  },
  'p-angle': {
    hints: [t`Make (1, 1, 0) a unit arrow first: divide by its length.`, t`Unit arrows (1, 0, 0) and $(1, 1, 0)/\sqrt2$; their dot product is cos θ.`],
    solution: t`$\cos\theta = 1/\sqrt2$, so θ = **45°**.`,
  },
  'p-contour': {
    hints: [t`Level 9 means $x^2 + y^2 = 9$.`, t`Compare with the circle $x^2 + y^2 = r^2$.`],
    solution: t`$r^2 = 9$, radius **3**. Level h has radius √h, so the rings get closer together as h grows.`,
  },
  'p-hottest': {
    hints: [t`Partial derivatives: treat the other variable as a constant.`, t`$T_x = -2x + 4$, $T_y = -4y$. Set both to 0.`],
    solution: t`x = 2, y = 0. $T(2, 0) = 50 - 4 - 0 + 8 =$ **54**.`,
  },
  // 26 Partial derivatives and tangent planes
  'p-mixed-partial': {
    hints: [t`$f_x$: differentiate in x, holding y fixed.`, t`$f_x = 3x^2y - 2y^2$. Now differentiate that in y.`],
    solution: t`$f_{xy} = 3x^2 - 4y$. At (1, 1): $3 - 4 =$ **−1**. (Differentiating in y first gives the same: mixed partials agree.)`,
  },
  'p-tangent-cone': {
    hints: [t`Tangent plane: $f(a, b) + f_x\,\Delta x + f_y\,\Delta y$.`, t`f(3, 4) = 5, $f_x = x/f = 0.6$, $f_y = y/f = 0.8$. Δx = 0.1, Δy = −0.1.`],
    solution: t`$5 + 0.6(0.1) + 0.8(-0.1) = 5 + 0.06 - 0.08 =$ **4.98**. (True value 4.9819.)`,
  },
  'p-steepest': {
    hints: [t`The steepest slope is the length of the gradient.`, t`$\nabla f = (2xy, x^2)$. At (2, 1)?`],
    solution: t`$\nabla f = (4, 4)$, length $\sqrt{32} = 4\sqrt2 \approx$ **5.657**.`,
  },
  'p-area-error': {
    hints: [t`x = 20, y = 15, dx = dy = 0.1.`, t`$dA = y\,dx + x\,dy$.`],
    solution: t`$15(0.1) + 20(0.1) = 1.5 + 2 =$ **3.5** m².`,
  },
  // 27 Optimization in several variables
  'p-crit-classify': {
    hints: [t`Set $f_x = 0$ and $f_y = 0$.`, t`$f_x = 2x - 2$, $f_y = 2y + 6$.`],
    solution: t`x = 1, y = −3. $f = 1 + 9 - 2 - 18 =$ **−10**. (Completing squares: $f = (x-1)^2 + (y+3)^2 - 10$, clearly a minimum.)`,
  },
  'p-saddle-d': {
    hints: [t`Second partials: $f_{xx} = 6x$, $f_{yy} = 2$, $f_{xy} = 0$.`, t`At x = −2: $f_{xx} = -12$.`],
    solution: t`$D = (-12)(2) - 0^2 =$ **−24**. D < 0: a saddle point.`,
  },
  'p-box-fence': {
    hints: [t`Lagrange: $\nabla(xy) = \lambda \nabla(2x + y)$.`, t`$(y, x) = \lambda(2, 1)$, so x = λ and y = 2λ: y = 2x.`],
    solution: t`$2x + 2x = 40 \Rightarrow x = 10$, y = 20. Area **200** m².`,
  },
  'p-closest': {
    hints: [t`$\nabla(x^2 + y^2) = \lambda \nabla(x + 2y)$.`, t`$(2x, 2y) = \lambda(1, 2)$, so y = 2x.`],
    solution: t`$x + 4x = 5 \Rightarrow x =$ **1**, y = 2. The closest point lies along the line's normal (1, 2).`,
  },
  // 28 Multiple integrals
  'p-dbl-rect': {
    hints: [t`Inner integral in y, with x held fixed.`, t`$\int_0^2 (x^2 + y)\,dy = 2x^2 + 2$.`],
    solution: t`$\int_0^1 (2x^2 + 2)\,dx = \tfrac23 + 2 = \tfrac83 \approx$ **2.667**.`,
  },
  'p-region-area': {
    hints: [t`For each x from 0 to 2, y runs from $x^2$ up to 2x.`, t`$\int_0^2 \int_{x^2}^{2x} 1\,dy\,dx$.`],
    solution: t`Inner: $2x - x^2$. Outer: $\left[x^2 - \tfrac{x^3}{3}\right]_0^2 = \tfrac43 \approx$ **1.333**.`,
  },
  'p-annulus': {
    hints: [t`In polar, $x^2 + y^2 = r^2$ and $dA = r\,dr\,d\theta$.`, t`$\int_0^{2\pi}\int_1^2 \dfrac{1}{r^2}\,r\,dr\,d\theta$.`],
    solution: t`Inner: $\int_1^2 \tfrac{dr}{r} = \ln 2$. Times $2\pi$: $2\pi\ln 2 \approx$ **4.355**.`,
  },
  'p-ball-mass': {
    hints: [t`$dV = \rho^2\sin\varphi\,d\rho\,d\varphi\,d\theta$. The angles give 4π.`, t`Mass = $4\pi \int_0^1 (1 + \rho^2)\rho^2\,d\rho$.`],
    solution: t`$4\pi\left(\tfrac13 + \tfrac15\right) = 4\pi \cdot \tfrac{8}{15} = \tfrac{32\pi}{15} \approx$ **6.702**.`,
  },
  // 29 Vector fields and the big theorems
  'p-work-parabola': {
    hints: [t`Along the path x = t, y = t², so F = (t², t).`, t`r′(t) = (1, 2t). F · r′ = ?`],
    solution: t`$F \cdot r' = t^2 + 2t^2 = 3t^2$, and $\int_0^1 3t^2\,dt =$ **1**. (F = ∇(xy), so it is also xy at (1, 1) minus at (0, 0).)`,
  },
  'p-green-cubic': {
    hints: [t`Curl (2D) = $\partial Q/\partial x - \partial P/\partial y$ with P = −y³, Q = x³.`, t`Curl = $3x^2 + 3y^2 = 3r^2$. Integrate over the unit disc with $dA = r\,dr\,d\theta$.`],
    solution: t`$\int_0^{2\pi}\int_0^1 3r^2 \cdot r\,dr\,d\theta = 2\pi \cdot \tfrac34 = \tfrac{3\pi}{2} \approx$ **4.712**.`,
  },
  'p-potential-exp': {
    hints: [t`Curl: $\partial(e^x + 2y)/\partial x$ against $\partial(y e^x)/\partial y$.`, t`Both are $e^x$, so f exists. Integrate $y e^x$ in x: $f = y e^x + g(y)$, then match $f_y$ with $e^x + 2y$.`],
    solution: t`$f_y = e^x + g'(y) = e^x + 2y$, so $g = y^2$. $f = y e^x + y^2$, and $f(1, 1) = e + 1 \approx$ **3.718**.`,
  },
  'p-flux-disk': {
    hints: [t`Divergence theorem: flux out = ∫∫ div F over the inside.`, t`div F = ∂x/∂x + ∂0/∂y = 1.`],
    solution: t`Flux = 1 × area of the disc = $4\pi \approx$ **12.566**.`,
  },
  // 30 Slope fields and numerical solutions
  'p-euler-hand': {
    hints: [t`Euler: $y_{new} = y + h \cdot f(x, y)$.`, t`Step 1 from (0, 1): slope 1. Step 2 from (0.5, 1.5): slope 2.`],
    solution: t`$y_1 = 1 + 0.5 \cdot 1 = 1.5$. $y_2 = 1.5 + 0.5 \cdot 2 =$ **2.5**. (True $y(1) = 2e - 2 \approx 3.44$: Euler with big steps is far off.)`,
  },
  'p-heun-hand': {
    hints: [t`k₁ = f(0, 1). Trial step: y = 1 + h·k₁ at x = 1.`, t`k₂ = f(1, trial y). Then y = 1 + h·(k₁ + k₂)/2.`],
    solution: t`k₁ = 1. Trial y = 2. k₂ = f(1, 2) = 3. $y = 1 + 1 \cdot \tfrac{1 + 3}{2} =$ **3**.`,
  },
  'p-rk4-gauss': {
    hints: [t`Check: differentiate $e^{-x^2}$ with the chain rule.`, t`$y' = -2x e^{-x^2} = -2xy$. So y(1) = $e^{-1}$.`],
    solution: t`$y(1) = e^{-1} \approx$ **0.3679**. RK4 with 20 steps agrees to about 6 decimals.`,
  },
  'p-phase-line': {
    hints: [t`Equilibria: g(y) = 0, so y = 0, 1, 3.`, t`$g(y) = -y^3 + 4y^2 - 3y$, $g'(y) = -3y^2 + 8y - 3$. Stable where g′ < 0.`],
    solution: t`$g'(0) = -3$ (stable), $g'(1) = 2$ (unstable), $g'(3) = -6$ (stable). **2** stable.`,
  },
  // 31 Exact solutions and models
  'p-sep-blowup': {
    hints: [t`Separate: $dy/y^2 = dx$.`, t`Integrate: $-1/y = x + C$. Use y(0) = 1 for C.`],
    solution: t`C = −1, so $y = \dfrac{1}{1 - x}$. $y(0.5) =$ **2**. (It blows up at x = 1.)`,
  },
  'p-linear-step': {
    hints: [t`Integrating factor $e^{\int 2\,dx} = e^{2x}$.`, t`$(y e^{2x})' = 4e^{2x}$, so $y e^{2x} = 2e^{2x} + C$.`],
    solution: t`$y = 2 + Ce^{-2x}$; y(0) = 0 gives C = −2. $y(1) = 2 - 2e^{-2} \approx$ **1.7293**.`,
  },
  'p-half-life-10': {
    hints: [t`$k = \ln(0.9)/3$ (negative: decay).`, t`Half-life T solves $e^{kT} = \tfrac12$: $T = \ln 2/|k|$.`],
    solution: t`$k = -0.10536/3 = -0.035120$. $T = 0.693147/0.035120 \approx$ **19.74** days.`,
  },
  'p-logistic-900': {
    hints: [t`$P(t) = \dfrac{K}{1 + A e^{-rt}}$ with $A = (K - P_0)/P_0 = 9$.`, t`Set $\dfrac{1000}{1 + 9e^{-0.2t}} = 900$ and solve for $e^{-0.2t}$.`],
    solution: t`$1 + 9e^{-0.2t} = \tfrac{10}{9} \Rightarrow e^{-0.2t} = \tfrac{1}{81} \Rightarrow t = \dfrac{\ln 81}{0.2} \approx$ **21.97**.`,
  },
  // 32 Second-order equations and systems
  'p-spring-period': {
    hints: [t`Characteristic equation: $2r^2 + 8 = 0$.`, t`$r = \pm 2i$: the angular frequency is 2. Period = 2π/ω.`],
    solution: t`ω = 2, so the period is $2\pi/2 = \pi \approx$ **3.1416** s.`,
  },
  'p-critical-root': {
    hints: [t`Critical damping: the discriminant $c^2 - 4mk$ is 0.`, t`$c^2 = 36$, c = 6. The double root is $-c/(2m)$.`],
    solution: t`c = 6, double root r = −6/2 = **−3**.`,
  },
  'p-resonance-amp': {
    hints: [t`Natural frequency $\omega_0 = \sqrt{k/m}$.`, t`Amplitude $1/\sqrt{(k - m\omega^2)^2 + (c\omega)^2}$; at ω = ω₀ the first term is 0.`],
    solution: t`$\omega_0 = 3$. Amplitude $1/(0.3 \times 3) = 1/0.9 \approx$ **1.111**: small friction, big response.`,
  },
  'p-lv-equilibrium': {
    hints: [t`Factor: x′ = x(2 − y), y′ = y(−3 + 0.5x).`, t`Coexistence: x, y both non-zero, so 2 − y = 0 and −3 + 0.5x = 0.`],
    solution: t`y = 2 and x = **6**.`,
  },
  // 33 Capstone: complex numbers and Fourier series
  'p-conjugate': {
    hints: [t`Expand like (a + b)(a − b).`, t`$4 - i^2$, and $i^2 = -1$.`],
    solution: t`$4 - (-1) =$ **5**. A number times its conjugate is $|z|^2$, always real.`,
  },
  'p-de-moivre': {
    hints: [t`$(r, \theta)^n = (r^n, n\theta)$.`, t`$2^6$ and $6 \times 60°$.`],
    solution: t`Length 64, angle 360°, which points along the positive real axis: **64**.`,
  },
  'p-euler-60': {
    hints: [t`$e^{i\theta} = \cos\theta + i\sin\theta$.`, t`θ = π/3 = 60°.`],
    solution: t`Real part cos 60° = **0.5** (imaginary part $\tfrac{\sqrt3}{2}$).`,
  },
  'p-sawtooth': {
    hints: [t`Parts: u = x, dv = sin 2x dx, so v = −cos(2x)/2.`, t`$\int_{-\pi}^{\pi} x\sin 2x\,dx = \left[-\tfrac{x\cos 2x}{2}\right]_{-\pi}^{\pi} + \tfrac12\int_{-\pi}^{\pi}\cos 2x\,dx$; the last integral is 0.`],
    solution: t`$\left[-\tfrac{x\cos 2x}{2}\right]_{-\pi}^{\pi} = -\tfrac{\pi}{2} - \tfrac{\pi}{2} = -\pi$. $b_2 = -\pi/\pi =$ **−1**. (In general $b_n = 2(-1)^{n+1}/n$.)`,
  },
  // 34 The finished calculator
  'p-cmd-integral': {
    hints: [t`F(4) − F(1) with $F = \tfrac23 x^{3/2}$.`, t`$4^{3/2} = 8$ and $1^{3/2} = 1$.`],
    solution: t`$\tfrac23(8 - 1) = \tfrac{14}{3} \approx$ **4.667**.`,
  },
  'p-cmd-zeros': {
    hints: [t`Each factor gives a zero.`, t`x − 1 = 0, x − 2 = 0, x − 3 = 0.`],
    solution: t`Zeros 1, 2, 3; the largest is **3**.`,
  },
  'p-cmd-nderiv': {
    hints: [t`Power rule on $x^3 - 2x$.`, t`$3x^2 - 2$ at x = 2.`],
    solution: t`$12 - 2 =$ **10**.`,
  },
  'p-cmd-solve': {
    hints: [t`This is the meeting point of $e^x$ and 3 − x from the Roots and slopes set.`, t`h(x) = eˣ + x − 3 changes sign between 0 and 1. Newton from 1 converges fast.`],
    solution: t`Newton: $1 \to 0.8069 \to 0.7921$. **0.7921.**`,
  },
  'p-cmd-d': {
    hints: [t`Product rule on $x^3 \cdot \sin x$.`, t`$3x^2\sin x + x^3\cos x$. Put in 0.`],
    solution: t`Both terms contain a power of x, so at 0 the derivative is **0**.`,
  },
  // 35 More commands
  'p-cmd-ode': {
    hints: [t`Write it as $y' - y = x$. Integrating factor $e^{-x}$.`, t`$(y e^{-x})' = x e^{-x}$. Integrate the right side by parts.`],
    solution: t`$y e^{-x} = -x e^{-x} - e^{-x} + C$, so $y = Ce^x - x - 1$; y(0) = 0 gives C = 1. $y(1) = e - 2 \approx$ **0.7183**.`,
  },
  'p-cmd-eig': {
    hints: [t`Trace 4 + 3, determinant 4·3 − 1·2.`, t`$\lambda^2 - 7\lambda + 10 = 0$.`],
    solution: t`$(\lambda - 2)(\lambda - 5) = 0$. Larger: **5**.`,
  },
}

/** Help for every problem: the core sets, then the physics (solutions-physics.js). */
export const SOLUTIONS = { ...CORE_SOLUTIONS, ...PHYSICS_SOLUTIONS, ...DISCRETE_SOLUTIONS }
