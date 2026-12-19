/**
 * Problem: Prove L'Hôpital's Rule and apply it to lim(sin x / x) as x→0
 * Shows both proofs of the same limit: squeeze theorem AND L'Hôpital
 * and explains why they agree.
 */
import SteppedProof from '../../../components/viz/SteppedProof.jsx'

const PROOF = {
  title: "L'Hôpital's Rule — and Two Proofs of the Same Limit",
  subtitle: "lim(sin x / x) as x→0, proved two ways — and why both give 1",
  problem: "\\lim_{x \\to 0}\\frac{\\sin x}{x} = 1 \\qquad \\lim_{x\\to a}\\frac{f(x)}{g(x)} \\stackrel{0/0}{=} \\lim_{x\\to a}\\frac{f'(x)}{g'(x)}",
  preamble: "L'Hôpital's Rule says: for 0/0 or ∞/∞ forms, you can replace the limit of a ratio with the limit of the ratio of derivatives. But why? And why can't you use it for every limit? We prove the rule, apply it to sin(x)/x, and compare with the squeeze theorem proof we already know.",
  steps: [
    {
      tag: "The Problem",
      instruction: "lim(sin x / x) as x→0 is an indeterminate form 0/0. Direct substitution gives 0/0 — which is undefined, not zero.",
      math: "\\lim_{x \\to 0}\\frac{\\sin x}{x} = \\frac{\\sin 0}{0} = \\frac{0}{0} \\quad \\leftarrow \\text{undefined — not zero, not one, not anything yet}",
      note: "0/0 is called indeterminate because different limits of this form can give different answers. For example: lim x/x = 1, lim x²/x = 0, lim x/x³ = ∞. The form 0/0 tells us nothing by itself — we need more information about how fast the top and bottom approach zero.",
      why: {
        tag: "What other indeterminate forms exist?",
        explanation: "0/0 and ∞/∞ are the forms where L'Hôpital applies directly. Other indeterminate forms (0·∞, ∞−∞, 0⁰, ∞⁰, 1^∞) can be converted to 0/0 or ∞/∞ through algebraic manipulation before applying the rule.",
        steps: [
          { text: "0/0 example: lim(sin x)/x — both approach 0, limit = 1" },
          { text: "∞/∞ example: lim(x²)/(eˣ) — both approach ∞, limit = 0 (exponential wins)" },
          { text: "0·∞ example: lim x·ln x as x→0⁺ — rewrite as lim (ln x)/(1/x) and apply L'Hôpital" },
          { text: "L'Hôpital does NOT apply to 1/2 + 3/4 = 0/0 style — only limits approaching the indeterminate form." },
        ],
      },
    },
    {
      tag: "Prove L'Hôpital's Rule",
      instruction: "L'Hôpital's Rule: if f(a) = g(a) = 0 and g′(a) ≠ 0, then lim f(x)/g(x) = f′(a)/g′(a).",
      math: "\\lim_{x\\to a}\\frac{f(x)}{g(x)} = \\lim_{x\\to a}\\frac{f(x)-f(a)}{g(x)-g(a)} = \\lim_{x\\to a}\\frac{\\dfrac{f(x)-f(a)}{x-a}}{\\dfrac{g(x)-g(a)}{x-a}} = \\frac{f'(a)}{g'(a)}",
      note: "This is the simple version of the proof. It works when f(a) = g(a) = 0. The general version (for ∞/∞ and for open intervals) uses Cauchy's Mean Value Theorem.",
      why: {
        tag: "Walk me through each equality sign in the proof.",
        explanation: "There are three equality signs. Each requires justification.",
        steps: [
          { text: "Step 1: f(x)/g(x) = [f(x)−f(a)]/[g(x)−g(a)]. This holds because f(a) = 0 and g(a) = 0, so f(x)−f(a) = f(x)−0 = f(x), and g(x)−g(a) = g(x)−0 = g(x). Subtracting zero doesn't change anything." },
          { text: "Step 2: [f(x)−f(a)]/[g(x)−g(a)] = [(f(x)−f(a))/(x−a)] / [(g(x)−g(a))/(x−a)]. We multiplied top and bottom by 1/(x−a) — valid since x ≠ a in the limit." },
          { text: "Step 3: As x→a, the top converges to f′(a) (by definition of derivative), the bottom to g′(a). Their ratio converges to f′(a)/g′(a), by the Limit Quotient Law." },
        ],
        why: {
          tag: "Why can we multiply top and bottom by 1/(x−a)?",
          explanation: "Multiplying numerator and denominator by the same nonzero quantity doesn't change the value of a fraction: A/B = (A·c)/(B·c) for any c ≠ 0. Here c = 1/(x−a) and x ≠ a in the limit (limits approach but never reach the point). This is the field axiom that division distributes.",
          steps: [
            { text: "Number example: 6/4 = (6·½)/(4·½) = 3/2. ✓ Multiplying both by ½ preserves the ratio." },
            { text: "Our case: [f(x)−f(a)]/[g(x)−g(a)] · (1/(x−a))/(1/(x−a)) — the 1/(x−a) factors cancel." },
          ],
          why: {
            tag: "What is the Limit Quotient Law?",
            explanation: "lim[f/g] = lim[f] / lim[g], provided lim[g] ≠ 0. Here lim[(f(x)−f(a))/(x−a)] = f′(a) and lim[(g(x)−g(a))/(x−a)] = g′(a) ≠ 0 (given). So the ratio of limits equals the limit of the ratio.",
          },
        },
      },
    },
    {
      tag: "Apply L'Hôpital",
      instruction: "Apply L'Hôpital's Rule to lim(sin x / x) as x→0. Differentiate top and bottom separately.",
      math: "\\lim_{x\\to 0}\\frac{\\sin x}{x} \\stackrel{\\scriptscriptstyle 0/0}{=} \\lim_{x\\to 0}\\frac{\\frac{d}{dx}\\sin x}{\\frac{d}{dx}x} = \\lim_{x\\to 0}\\frac{\\cos x}{1} = \\cos 0 = 1",
      note: "f(x) = sin x, f′(x) = cos x. g(x) = x, g′(x) = 1. The 0/0 condition is met: sin(0) = 0 and 0 = 0. The rule applies, and the limit is cos(0)/1 = 1.",
      why: {
        tag: "Wait — d/dx[sin x] = cos x was proved using lim(sin x/x) = 1. Isn't this circular?",
        explanation: "Yes — and this is one of the most important logical traps in calculus. We proved d/dx[sin x] = cos x using the squeeze theorem, which required lim(sin x/x) = 1 as a lemma. If we then use L'Hôpital to prove lim(sin x/x) = 1 using d/dx[sin x] = cos x, we have a circular argument. Each proof assumes the other.",
        steps: [
          { text: "The squeeze theorem proof: lim(sin x/x) = 1 proved geometrically → used to prove d/dx[sin x] = cos x. No circularity." },
          { text: "L'Hôpital applied to sin x/x: uses d/dx[sin x] = cos x → but that was proved using lim(sin x/x) = 1. Circular!" },
          { text: "Conclusion: L'Hôpital confirms the result but does NOT provide an independent proof of it here. The squeeze theorem proof is the foundational one." },
        ],
        why: {
          tag: "Why do two valid proofs give the same answer if one is circular?",
          explanation: "Both proofs give 1 because the result is true. The issue is not correctness but justification. A circular argument isn't wrong about the conclusion — it's wrong about the reasoning. It says 'A is true because B is true because A is true' — which proves nothing, even if A happens to be true. Mathematics requires that each step be independently justified.",
        },
      },
    },
    {
      tag: "When L'Hôpital Fails",
      instruction: "L'Hôpital's Rule cannot be applied when the limit is NOT an indeterminate form. Common mistakes:",
      math: "\\lim_{x\\to 0}\\frac{x^2 + 1}{x + 2} = \\frac{1}{2} \\quad \\text{NOT} \\quad \\frac{2x}{1} = 0",
      note: "This limit is NOT 0/0 — at x = 0, the numerator is 1 and the denominator is 2. Direct substitution works. Applying L'Hôpital anyway gives the wrong answer.",
      why: {
        tag: "Why does L'Hôpital give the wrong answer here?",
        explanation: "The rule requires f(a) = g(a) = 0 (or both infinite). Here g(0) = 2 ≠ 0. The algebraic manipulation in the proof — writing [f(x)−f(a)]/[g(x)−g(a)] — doesn't simplify to f(x)/g(x) unless f(a) = g(a) = 0. The derivation breaks down, and the formula no longer applies.",
        steps: [
          { text: "Correct: lim_{x→0} (x²+1)/(x+2) = (0+1)/(0+2) = 1/2 by direct substitution." },
          { text: "Wrong: applying L'Hôpital gives lim_{x→0} 2x/1 = 0. This is incorrect." },
          { text: "Lesson: always verify the 0/0 or ∞/∞ form before applying L'Hôpital." },
        ],
      },
    },
    {
      tag: "Cauchy MVT — the full proof",
      instruction: "The general L'Hôpital's Rule (for open intervals, not just at a point) is proved using Cauchy's Mean Value Theorem.",
      math: "\\frac{f(b)-f(a)}{g(b)-g(a)} = \\frac{f'(c)}{g'(c)} \\quad \\text{for some } c \\in (a,b)",
      note: "Cauchy's MVT generalises the standard MVT to ratios. Standard MVT: f(b)−f(a) = f′(c)·(b−a). Cauchy: [f(b)−f(a)]/[g(b)−g(a)] = f′(c)/g′(c). Setting g(x) = x recovers the standard MVT.",
      why: {
        tag: "How is Cauchy's MVT proved?",
        explanation: "Define h(x) = f(x) − f(a) − [f(b)−f(a)]/[g(b)−g(a)] · [g(x) − g(a)]. Then h(a) = 0 and h(b) = 0. By Rolle's Theorem, h′(c) = 0 for some c ∈ (a,b). Computing h′(c) = 0 gives exactly the Cauchy MVT.",
        why: {
          tag: "What is Rolle's Theorem?",
          explanation: "Rolle's Theorem: if f is continuous on [a,b], differentiable on (a,b), and f(a) = f(b), then f′(c) = 0 for some c ∈ (a,b). Intuitively: if a function starts and ends at the same value, it must have a horizontal tangent somewhere in between.",
          why: {
            tag: "Why must there be a horizontal tangent? (Extreme Value Theorem)",
            explanation: "f must attain its maximum and minimum on [a,b] by the Extreme Value Theorem (which requires continuity and completeness of ℝ). If the max or min is in the interior (not at the endpoints), then f′ = 0 there — that's the horizontal tangent. If both extrema are at the endpoints and f(a) = f(b), then f is constant and f′ = 0 everywhere.",
          },
        },
      },
    },
    {
      tag: "Two Proofs — One Truth",
      instruction: "Compare the two proofs of lim(sin x/x) = 1. One is foundational. One is confirmatory.",
      math: "\\underbrace{\\cos h < \\frac{\\sin h}{h} < 1 \\implies \\lim = 1}_{\\text{Squeeze Theorem — foundational, no circularity}} \\qquad \\underbrace{\\frac{d/dx\\,\\sin x}{d/dx\\, x}\\bigg|_0 = \\frac{\\cos 0}{1} = 1}_{\\text{L'Hôpital — confirmatory, circular here}}",
      note: "Both are valid mathematical reasoning — but only the squeeze theorem proof is logically independent. The L'Hôpital proof confirms the answer after the fact. This distinction matters enormously for building reliable mathematical understanding.",
      why: {
        tag: "Is there a non-circular L'Hôpital proof of lim(sin x/x)?",
        explanation: "Yes — if you define sin x via its Taylor series: sin x = x − x³/3! + x⁵/5! − …, then sin x/x = 1 − x²/3! + x⁴/5! − …, and the limit as x→0 is 1, independently of the geometric definition. Under this approach, d/dx[sin x] = cos x is proved from the series, which doesn't require lim(sin x/x) = 1. No circularity. But the series approach requires knowing what Taylor series are — a later topic.",
      },
    },
    {
      tag: "Conclusion",
      instruction: "L'Hôpital's Rule is a powerful shortcut — but it rests on the same foundations as everything else.",
      math: "\\lim_{x\\to a}\\frac{f(x)}{g(x)} \\stackrel{\\scriptscriptstyle 0/0 \\text{ or } \\infty/\\infty}{=} \\lim_{x\\to a}\\frac{f'(x)}{g'(x)}",
      note: "The rule is a theorem — not an axiom. It is proved from Cauchy's MVT, which is proved from Rolle's Theorem, which is proved from the Extreme Value Theorem, which requires completeness of ℝ. There is no shortcut that avoids the foundations.",
      why: {
        tag: "Full dependency chain",
        explanation: "The proof structure for L'Hôpital:",
        steps: [
          { text: "L'Hôpital's Rule  ← the theorem" },
          { text: "↳ Cauchy's Mean Value Theorem" },
          { text: "↳ Rolle's Theorem" },
          { text: "↳ Extreme Value Theorem (continuous function on closed interval attains extrema)" },
          { text: "↳ Completeness of ℝ (bounded monotone sequences converge)" },
          { text: "↳ Limit Quotient Law (for the ratio of limits)" },
          { text: "↳ Differentiability implies continuity" },
          { text: "↳ Field axioms of real numbers" },
        ],
      },
    },
  ],
}

export default function LHopitalProof() {
  return <SteppedProof kind="Proof · L'Hôpital's Rule" proof={PROOF} />
}
