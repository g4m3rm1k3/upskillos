/**
 * A GPS-style "step-by-step with infinite Why?" proof component.
 * Each step has an instruction, the math, and a recursive why chain
 * the student can drill into as deep as they need.
 * Data shape:
 *   { id, tag, instruction, math, note?, why?: { title, explanation, math?, why?: {...} } }
 */
import SteppedProof from '../../../components/viz/SteppedProof.jsx'

const PROOF = {
  title: "Differentiating h(x) = sin(x³) from First Principles",
  problem: "h'(a) = \\lim_{x \\to a} \\frac{\\sin(x^3) - \\sin(a^3)}{x - a} = \\ ?",
  preamble: "We will prove h′(a) = cos(a³)·3a² using only the definition of the derivative — no Chain Rule assumed. Each step introduces exactly one idea. Click Why? at any step to drill down.",
  steps: [
    {
      tag: "Definition",
      instruction: "Write h′(a) as a limit using the definition of the derivative.",
      math: "h'(a) = \\lim_{x \\to a} \\frac{h(x) - h(a)}{x - a} = \\lim_{x \\to a} \\frac{\\sin(x^3) - \\sin(a^3)}{x - a}",
      note: "We are not using any differentiation rules yet. This limit IS the definition of the derivative — everything else must be derived from it.",
      why: {
        tag: "Limit Definition",
        title: "What is a derivative, really?",
        explanation: "The derivative h′(a) measures the instantaneous rate of change of h at the point a. We define it as the limit of average rates of change over smaller and smaller intervals [a, x] as x approaches a.",
        math: "h'(a) = \\lim_{x \\to a} \\frac{h(x) - h(a)}{x - a}",
        why: {
          tag: "Why a limit?",
          title: "Why can't we just compute (h(x)−h(a))/(x−a) at x=a directly?",
          explanation: "At x = a exactly, the difference quotient becomes (h(a)−h(a))/(a−a) = 0/0, which is undefined. The limit asks: what value does this ratio approach as x gets arbitrarily close to a, without ever equaling a? That approaching value is the derivative.",
          math: "\\frac{h(a)-h(a)}{a-a} = \\frac{0}{0} \\quad \\leftarrow \\text{undefined, not zero}",
          why: {
            tag: "0/0 and Limits",
            title: "What does 0/0 actually mean?",
            explanation: "The expression 0/0 is called an indeterminate form — it doesn't have a fixed value. Depending on how the numerator and denominator approach 0, the ratio could approach any number, or even infinity, or fail to exist. The limit process examines the ratio's behavior near the point, bypassing the singularity at the point itself.",
          },
        },
      },
    },

    {
      tag: "Algebra",
      instruction: "Multiply and divide by (x³ − a³) — a strategic form of the number 1.",
      math: "= \\lim_{x \\to a} \\frac{\\sin(x^3) - \\sin(a^3)}{x^3 - a^3} \\cdot \\frac{x^3 - a^3}{x - a}",
      note: "The expression (x³−a³)/(x³−a³) = 1, so we haven't changed the value. But we have changed the structure in a way that will let us recognize two hidden derivatives.",
      why: {
        tag: "Algebra Trick",
        title: "Why multiply by (x³−a³)/(x³−a³)?",
        explanation: "The original limit has sin(x³)−sin(a³) in the numerator and (x−a) in the denominator. The 'inside' of the sine (x³) and the 'outside denominator' (x−a) don't match. We need to introduce the expression x³−a³ to bridge them — it matches the inside of sine, AND it factors against (x−a).",
        why: {
          tag: "The Goal",
          title: "What are we trying to produce?",
          explanation: "We want to split this into two limits. The first will be (sin(x³)−sin(a³))/(x³−a³), which we'll recognize as the derivative of sin at x³. The second will be (x³−a³)/(x−a), which is the derivative of x³ at a. But to split them, both pieces must exist as separate limits — which requires the Limit Product Law.",
          why: {
            tag: "Limit Product Law",
            title: "Why can we split a limit into a product?",
            explanation: "The Limit Product Law states: if lim f(x) = L and lim g(x) = M (both existing and finite), then lim[f(x)·g(x)] = L·M. This is a theorem, not an axiom — it must be proved from the ε-δ definition of limits. It tells us splitting is valid provided both limits exist.",
            math: "\\lim_{x\\to a}[f(x)\\cdot g(x)] = \\lim_{x\\to a}f(x) \\cdot \\lim_{x\\to a}g(x)",
            why: {
              tag: "ε-δ Proof Sketch",
              title: "How is the Product Law proved?",
              explanation: "Write f(x)g(x) − LM = f(x)(g(x)−M) + M(f(x)−L). Apply the triangle inequality: |f(x)g(x)−LM| ≤ |f(x)|·|g(x)−M| + |M|·|f(x)−L|. Since f is bounded near a (differentiability implies continuity implies boundedness), and both |g(x)−M| and |f(x)−L| can be made arbitrarily small, the whole expression can be made < ε.",
            },
          },
        },
      },
    },

    {
      tag: "Limit Law",
      instruction: "Apply the Limit Product Law to separate into two independent limits.",
      math: "= \\underbrace{\\lim_{x \\to a} \\frac{\\sin(x^3) - \\sin(a^3)}{x^3 - a^3}}_{\\text{Limit A}} \\cdot \\underbrace{\\lim_{x \\to a} \\frac{x^3 - a^3}{x - a}}_{\\text{Limit B}}",
      note: "Now we have two separate jobs. Limit B looks exactly like a derivative definition. Limit A needs a variable substitution to reveal what it is.",
      why: {
        tag: "Limit Product Law",
        title: "Is it always legal to split a limit like this?",
        explanation: "Only when both individual limits exist and are finite. If one of the limits were infinite, or failed to exist, you could not split them. Here, Limit A = cos(a³) (we'll show this) and Limit B = 3a² — both finite, so the split is valid.",
        why: {
          tag: "Why does this matter?",
          title: "What's wrong with skipping straight to the answer?",
          explanation: "If you write 'derivative of sin(x³) = cos(x³)·3x² by the Chain Rule' without proving it, you've assumed the conclusion. In rigorous mathematics — and in building real understanding — every equality sign must be justified by a named law or definition. Here, each = sign corresponds to a specific theorem.",
        },
      },
    },

    {
      tag: "Recognition",
      instruction: "Recognize Limit B: it's the definition of d/dx[x³] evaluated at x = a.",
      math: "\\lim_{x \\to a} \\frac{x^3 - a^3}{x - a} = \\left.\\frac{d}{dx}\\, x^3\\right|_{x=a} = 3a^2",
      note: "The pattern f(x)−f(a) / (x−a) as x→a is precisely the definition of f′(a). Here f(x) = x³, so this limit is the derivative of x³ at x = a.",
      why: {
        tag: "Power Rule",
        title: "Why does d/dx[x³] = 3x²?",
        explanation: "Apply the limit definition directly to f(x) = x³. The key is expanding (x+h)³ using the Binomial Theorem, which tells us exactly which terms survive after cancellation.",
        math: "\\frac{d}{dx}x^3 = \\lim_{h\\to 0}\\frac{(x+h)^3 - x^3}{h}",
        steps: [
          { text: "Expand (x+h)³ using the Binomial Theorem:", math: "(x+h)^3 = x^3 + 3x^2h + 3xh^2 + h^3" },
          { text: "Subtract x³ and divide by h — x³ cancels exactly:", math: "\\frac{3x^2h + 3xh^2 + h^3}{h} = 3x^2 + 3xh + h^2" },
          { text: "Take the limit as h→0 — all terms with h vanish:", math: "\\lim_{h\\to 0}(3x^2 + 3xh + h^2) = 3x^2" },
        ],
        why: {
          tag: "Binomial Theorem",
          title: "Why does (x+h)³ expand that way?",
          explanation: "(a+b)ⁿ = Σ C(n,k) aⁿ⁻ᵏ bᵏ. The coefficient C(3,1) = 3 is the number of ways to pick exactly one copy of h from three factors (x+h)(x+h)(x+h). The coefficient 3 in '3x²h' is a counting result — it comes from combinatorics, not just algebra.",
          math: "(x+h)^3 = \\binom{3}{0}x^3 + \\binom{3}{1}x^2h + \\binom{3}{2}xh^2 + \\binom{3}{3}h^3",
          why: {
            tag: "Combinatorics",
            title: "Why is C(3,1) = 3?",
            explanation: "C(n,k) = n! / (k!(n−k)!) counts the ways to choose k items from n without regard to order. C(3,1) = 3!/1!2! = 6/2 = 3. Concretely: when expanding (x+h)(x+h)(x+h), you can choose h from the 1st, 2nd, or 3rd factor — exactly 3 ways. That is why the coefficient of x²h is 3.",
          },
        },
      },
    },

    {
      tag: "Substitution",
      instruction: "Evaluate Limit A using the substitution u = x³. As x→a, we have u→a³.",
      math: "\\lim_{x \\to a} \\frac{\\sin(x^3) - \\sin(a^3)}{x^3 - a^3} = \\lim_{u \\to a^3} \\frac{\\sin(u) - \\sin(a^3)}{u - a^3} = \\left.\\frac{d}{du}\\sin u\\right|_{u=a^3}",
      note: "Setting u = x³ re-labels the variable. Since x³ is a continuous function of x, as x→a we get u = x³ → a³ continuously — the substitution is valid.",
      why: {
        tag: "Substitution Validity",
        title: "Why is substituting u = x³ in a limit valid?",
        explanation: "A limit substitution u = g(x) is valid when g is continuous at a. Continuity means: as x→a, g(x)→g(a). Since x³ is continuous everywhere (it's a polynomial), x→a guarantees x³→a³. After substitution, the limit variable changes from x→a to u→a³.",
        why: {
          tag: "Continuity of Polynomials",
          title: "Why is x³ continuous?",
          explanation: "A polynomial p(x) = xⁿ is continuous at every point a because lim_{x→a} xⁿ = aⁿ. This follows from the ε-δ definition: |xⁿ − aⁿ| can be made arbitrarily small by making |x−a| small — the Binomial Theorem gives an explicit bound.",
        },
      },
    },

    {
      tag: "Theorem",
      instruction: "Evaluate d/du[sin u] at u = a³. This requires the angle addition formula and the squeeze theorem.",
      math: "\\left.\\frac{d}{du}\\sin u\\right|_{u=a^3} = \\cos(a^3)",
      note: "This is the deepest part of the proof. d/du[sin u] = cos u is itself a theorem that depends on two things: the angle addition identity for sine, and the fundamental limit lim(sin h/h) = 1.",
      why: {
        tag: "Sine Derivative",
        title: "Prove that d/du[sin u] = cos u from the definition.",
        explanation: "Apply the limit definition to f(u) = sin u. The proof requires expanding sin(u+h) — which forces us to use the angle addition formula.",
        math: "\\frac{d}{du}\\sin u = \\lim_{h\\to 0}\\frac{\\sin(u+h) - \\sin u}{h}",
        steps: [
          { text: "Expand sin(u+h) using the angle addition formula:", math: "\\sin(u+h) = \\sin u \\cos h + \\cos u \\sin h" },
          { text: "Substitute and group:", math: "= \\lim_{h\\to 0}\\left[\\sin u \\cdot\\frac{\\cos h - 1}{h} + \\cos u \\cdot\\frac{\\sin h}{h}\\right]" },
          { text: "Apply the two fundamental trig limits (see Why below):", math: "= \\sin u \\cdot 0 \\;+\\; \\cos u \\cdot 1 = \\cos u" },
        ],
        why: {
          tag: "Angle Addition",
          title: "Why does sin(u+h) = sin u cos h + cos u sin h?",
          explanation: "This is the angle addition identity for sine. It comes from the geometry of the unit circle — specifically, from computing the same chord length two different ways (using the Pythagorean theorem and using rotational symmetry). It is not algebraically obvious and must be proved geometrically.",
          steps: [
            { text: "Place two unit vectors at angles u and u+h on the unit circle. Their coordinates are (cos u, sin u) and (cos(u+h), sin(u+h))." },
            { text: "The squared distance between them equals (cos(u+h)−cos u)² + (sin(u+h)−sin u)² by the Pythagorean theorem." },
            { text: "By rotational symmetry of the circle, this distance depends only on the arc h between them — same as the distance from (1,0) to (cos h, sin h), which equals 2−2cos h." },
            { text: "Expanding and equating the two distance formulas forces: cos(u+h) = cos u cos h − sin u sin h, and differentiation or a π/2 shift gives the sine formula." },
          ],
          why: {
            tag: "Two Trig Limits",
            title: "How do we know lim(sin h/h) = 1 and lim((cos h−1)/h) = 0?",
            explanation: "These two limits are the foundation of all trig calculus. The first is proved by the Squeeze Theorem using a geometric area argument on the unit circle. The second follows from the first by algebra.",
            steps: [
              { text: "For 0 < h < π/2, compare three areas on the unit circle:", math: "\\tfrac{1}{2}\\sin h < \\tfrac{1}{2}h < \\tfrac{1}{2}\\tan h" },
              { text: "Dividing through by ½ sin h and taking reciprocals:", math: "\\cos h < \\frac{\\sin h}{h} < 1" },
              { text: "As h→0, cos h→1 and 1→1. By the Squeeze Theorem:", math: "\\lim_{h\\to 0}\\frac{\\sin h}{h} = 1" },
              { text: "For the second limit, multiply by (cos h+1)/(cos h+1):", math: "\\frac{\\cos h - 1}{h} = \\frac{\\cos^2 h - 1}{h(\\cos h+1)} = \\frac{-\\sin^2 h}{h(\\cos h+1)} = -\\frac{\\sin h}{h}\\cdot\\frac{\\sin h}{\\cos h+1} \\to -1 \\cdot 0 = 0" },
            ],
            why: {
              tag: "Squeeze Theorem",
              title: "What is the Squeeze Theorem and why does it apply here?",
              explanation: "The Squeeze Theorem: if g(x) ≤ f(x) ≤ k(x) near a, and lim g(x) = lim k(x) = L, then lim f(x) = L. It applies here because (sin h)/h is sandwiched between cos h and 1 — two functions that both approach 1 as h→0. The theorem is proved from the ε-δ definition: if f is within ε of L on both sides, it must be within ε of L.",
              why: {
                tag: "Why Radians?",
                title: "Why does the area argument require radians?",
                explanation: "The sector area formula Area = ½r²θ = ½θ (for r=1) holds only when θ is measured in radians. By definition, one radian is the angle that subtends an arc of length 1 on a unit circle. If you used degrees, θ would need a factor of π/180, and you'd get lim(sin h/h) = π/180 instead of 1. All derivatives of trig functions would pick up this constant factor — which is why calculus always uses radians.",
              },
            },
          },
        },
      },
    },

    {
      tag: "Conclusion",
      instruction: "Multiply the two limits together to produce the final answer.",
      math: "h'(a) = \\underbrace{\\cos(a^3)}_{\\text{Limit A}} \\cdot \\underbrace{3a^2}_{\\text{Limit B}} = \\cos(a^3) \\cdot 3a^2",
      note: "The Chain Rule has now emerged from first principles. We never applied a rule — we watched it develop from the definition of the derivative, algebra, and the geometry of the unit circle.",
      why: {
        tag: "What just happened?",
        title: "Why did the Chain Rule appear without us using it?",
        explanation: "The Chain Rule says d/dx[f(g(x))] = f′(g(x))·g′(x). We got exactly: [d/du sin u evaluated at u=a³] × [d/dx x³ evaluated at x=a] = cos(a³)·3a². The structure of the chain rule isn't a formula to memorize — it's the inevitable consequence of how composite functions interact with limit-based derivatives.",
        why: {
          tag: "The Full Dependency Chain",
          title: "What was the complete dependency hierarchy of this proof?",
          explanation: "Every step in this proof rested on a lower layer. The full chain from top to bottom:",
          steps: [
            { text: "h′(a) = cos(a³)·3a²  ← this theorem" },
            { text: "Depends on: Limit Product Law, definition of derivative" },
            { text: "Depends on: Power Rule (via Binomial Theorem), d/du[sin u] = cos u" },
            { text: "Depends on: Angle Addition Formula (geometric), lim(sin h/h) = 1" },
            { text: "Depends on: Squeeze Theorem, unit circle geometry, radian measure" },
            { text: "Depends on: Real number completeness, the ε-δ definition of limits, order axioms" },
          ],
        },
      },
    },
  ],
}

export default function RecursiveProofStepper() {
  return <SteppedProof kind="Proof from first principles" proof={PROOF} />
}
