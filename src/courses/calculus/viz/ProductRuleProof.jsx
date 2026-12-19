/**
 * Problem: Prove d/dx[f(x)·g(x)] = f′(x)·g(x) + f(x)·g′(x)
 * Demonstrated on: d/dx[x²·sin x]
 * Geometric interpretation: area of a growing rectangle
 * Every algebra trick is shown with numbers first.
 */
import SteppedProof from '../../../components/viz/SteppedProof.jsx'

const PROOF = {
  title: "The Product Rule: d/dx[f·g] = f′g + fg′",
  subtitle: "Proved from first principles, with geometric interpretation",
  problem: "\\frac{d}{dx}\\left[x^2 \\cdot \\sin x\\right] = 2x\\sin x + x^2\\cos x",
  preamble: "The product rule is not obvious — in fact, the first guess (d/dx[f·g] = f′·g′) is wrong. We prove the correct formula from the limit definition, using the 'add a clever zero' algebraic trick. Then we verify geometrically using a growing rectangle.",
  steps: [
    {
      tag: "The Wrong Guess",
      instruction: "First, let's see why the naive guess d/dx[f·g] = f′·g′ is wrong — so we know what we're actually proving.",
      math: "\\frac{d}{dx}[x^2 \\cdot x^3] \\stackrel{?}{=} 2x \\cdot 3x^2 = 6x^3 \\quad \\text{WRONG}",
      note: "The correct answer: d/dx[x⁵] = 5x⁴. The wrong formula gives 6x³. The product rule is not 'differentiate each part separately and multiply.' We need to prove what it actually is.",
      why: {
        tag: "Why doesn't d/dx[f·g] = f′·g′?",
        explanation: "Because derivatives measure rates of change, and the rate of change of a product depends on how both parts change together — not independently. Think of area: if a rectangle has sides f and g, and both are growing, the new area isn't just the product of the growth rates. It's the old width times the new height growth, plus the old height times the new width growth.",
        why: {
          tag: "Numerical demonstration",
          explanation: "Let f(x) = x² and g(x) = x³. Their product is h(x) = x⁵. At x = 1: h(1) = 1, h(1.001) ≈ 1.005. So h′(1) ≈ 5. But f′(1)·g′(1) = 2·3 = 6 ≠ 5. The correct rule gives f′g + fg′ = 2(1)(1) + (1)(3) = 5. ✓",
        },
      },
    },
    {
      tag: "Definition",
      instruction: "Write the derivative of h(x) = f(x)·g(x) using the limit definition.",
      math: "h'(x) = \\lim_{\\Delta x \\to 0} \\frac{f(x+\\Delta x)\\cdot g(x+\\Delta x) - f(x)\\cdot g(x)}{\\Delta x}",
      note: "We use Δx instead of h here to avoid confusion with the function h(x). This is identical to the limit definition — just different notation.",
      why: {
        tag: "Why write it this way with Δx?",
        explanation: "The limit definition says: h′(x) = lim_{Δx→0} [h(x+Δx) − h(x)] / Δx. Substituting h(x) = f(x)·g(x) gives the expression above. We use Δx (delta x, meaning 'a small change in x') to make it clear we're talking about an increment in the input, not a function named h.",
        why: {
          tag: "What does h(x+Δx) mean exactly?",
          explanation: "It means: evaluate the function at the input x + Δx instead of x. If h(x) = f(x)·g(x), then h(x+Δx) = f(x+Δx)·g(x+Δx). Both f and g get evaluated at the shifted input x+Δx. Think of it as asking: what does the product equal when x moves a tiny bit to the right?",
        },
      },
    },
    {
      tag: "Algebra Trick",
      instruction: "Add and subtract f(x+Δx)·g(x) inside the numerator. This equals zero, so the value is unchanged — but it splits the expression into two recognisable pieces.",
      math: "= \\lim_{\\Delta x \\to 0} \\frac{f(x+\\Delta x)\\cdot g(x+\\Delta x) \\;\\mathbf{-\\; f(x+\\Delta x)\\cdot g(x) \\;+\\; f(x+\\Delta x)\\cdot g(x)} \\;-\\; f(x)\\cdot g(x)}{\\Delta x}",
      note: "The bolded terms sum to zero: −f(x+Δx)·g(x) + f(x+Δx)·g(x) = 0. Adding zero doesn't change the value. But now we can group differently.",
      why: {
        tag: "Why add zero? What's the plan?",
        explanation: "We need to split a single difference quotient into two parts — one that will become f′·g and one that will become f·g′. The expression as written doesn't factor cleanly. By adding and subtracting the same term, we manufacture the grouping we need.",
        steps: [
          { text: "Number analogy: 15 − 6 = 15 − 10 + 10 − 6 = 5 + 4 = 9. Adding and subtracting 10 doesn't change the value but splits the calculation." },
          { text: "Our case: A·D − B·C is hard to factor. But A·D − A·C + A·C − B·C = A(D−C) + C(A−B) — two clean groups." },
          { text: "In our limit: A = f(x+Δx), B = f(x), C = g(x), D = g(x+Δx). We add and subtract A·C = f(x+Δx)·g(x)." },
        ],
        why: {
          tag: "Is this always a valid algebra move?",
          explanation: "Yes. Adding and subtracting the same quantity is equivalent to adding zero: a + 0 = a. Adding zero is always valid by the additive identity axiom (a field axiom of the real numbers). The trick is choosing which zero to add so that the resulting expression can be factored usefully.",
        },
      },
    },
    {
      tag: "Algebra",
      instruction: "Group into two fractions by factoring. Each fraction has Δx in the denominator.",
      math: "= \\lim_{\\Delta x \\to 0} \\left[ f(x+\\Delta x) \\cdot \\frac{g(x+\\Delta x) - g(x)}{\\Delta x} + g(x) \\cdot \\frac{f(x+\\Delta x) - f(x)}{\\Delta x} \\right]",
      note: "First group: f(x+Δx)·[g(x+Δx)−g(x)] / Δx. Second group: g(x)·[f(x+Δx)−f(x)] / Δx. These are not arbitrary — each fraction is a difference quotient in disguise.",
      why: {
        tag: "How does the grouping work? Show the algebra step by step.",
        explanation: "Take the numerator from Step 3 and factor by grouping — the same technique used in high school algebra.",
        steps: [
          { text: "The numerator is: f(x+Δx)·g(x+Δx) − f(x+Δx)·g(x) + f(x+Δx)·g(x) − f(x)·g(x)" },
          { text: "Group the first two terms: f(x+Δx)·[g(x+Δx) − g(x)]", math: "f(x+\\Delta x)\\cdot[g(x+\\Delta x) - g(x)]" },
          { text: "Group the last two terms: g(x)·[f(x+Δx) − f(x)]", math: "g(x)\\cdot[f(x+\\Delta x) - f(x)]" },
          { text: "Divide the whole thing by Δx — split across the two groups:", math: "f(x+\\Delta x)\\cdot\\frac{g(x+\\Delta x)-g(x)}{\\Delta x} + g(x)\\cdot\\frac{f(x+\\Delta x)-f(x)}{\\Delta x}" },
        ],
        why: {
          tag: "Why is splitting a fraction across addition valid?",
          explanation: "(A + B)/C = A/C + B/C — this is the distributive property of division over addition, which follows from the field axioms. Numerically: (6 + 4)/2 = 6/2 + 4/2 = 3 + 2 = 5 ✓. We're applying this to (first group + second group)/Δx.",
          steps: [
            { text: "Number check: (6 + 4)/2 = 10/2 = 5. Split: 6/2 + 4/2 = 3 + 2 = 5. ✓" },
            { text: "Variable check: (3x + 6)/3 = 3x/3 + 6/3 = x + 2. ✓" },
            { text: "Our case: [A + B]/Δx = A/Δx + B/Δx where A and B are the two grouped terms. ✓" },
          ],
        },
      },
    },
    {
      tag: "Recognition",
      instruction: "Recognise the two difference quotients. Each is a derivative definition.",
      math: "\\frac{g(x+\\Delta x) - g(x)}{\\Delta x} \\xrightarrow{\\Delta x \\to 0} g'(x) \\qquad \\frac{f(x+\\Delta x) - f(x)}{\\Delta x} \\xrightarrow{\\Delta x \\to 0} f'(x)",
      note: "The pattern [q(x+Δx) − q(x)] / Δx as Δx → 0 is the definition of q′(x). Both fractions match this pattern — one for g and one for f.",
      why: {
        tag: "Why can we take each limit separately?",
        explanation: "The Limit Sum Law: lim[A + B] = lim[A] + lim[B] when both limits exist. The Limit Product Law: lim[c·A] = c·lim[A] when c is a constant (or approaches a limit). Both laws apply here, provided f and g are differentiable — meaning their difference quotients converge.",
        why: {
          tag: "What happens to f(x+Δx) as Δx→0?",
          explanation: "f(x+Δx) → f(x) because f is differentiable, which implies f is continuous, which means small changes in input produce small changes in output. So lim_{Δx→0} f(x+Δx) = f(x). This is the 'differentiability implies continuity' theorem.",
          why: {
            tag: "Prove: differentiability implies continuity",
            explanation: "If f′(x) exists, then: f(x+Δx) − f(x) = [f(x+Δx)−f(x)]/Δx · Δx → f′(x) · 0 = 0 as Δx→0. So f(x+Δx) → f(x). The function can't have a jump discontinuity at a point where it's differentiable — a jump would make the difference quotient blow up.",
            math: "f(x+\\Delta x) - f(x) = \\frac{f(x+\\Delta x)-f(x)}{\\Delta x} \\cdot \\Delta x \\to f'(x) \\cdot 0 = 0",
          },
        },
      },
    },
    {
      tag: "Geometry",
      instruction: "Understand the Product Rule geometrically using a rectangle whose sides are f(x) and g(x).",
      math: "\\Delta A = f(x+\\Delta x)\\cdot g(x+\\Delta x) - f(x)\\cdot g(x) \\approx f'(x)\\cdot g(x)\\cdot\\Delta x + f(x)\\cdot g'(x)\\cdot\\Delta x",
      note: "A rectangle with sides f and g has area A = f·g. When x increases by Δx, both sides grow. The new area minus the old area equals the three new strips — two large ones (the product rule terms) and one tiny corner (which vanishes in the limit).",
      why: {
        tag: "Show me the rectangle picture in detail.",
        explanation: "Draw a rectangle with width f(x) and height g(x). When x changes by Δx, width becomes f(x+Δx) ≈ f(x) + f′(x)Δx and height becomes g(x+Δx) ≈ g(x) + g′(x)Δx.",
        steps: [
          { text: "New area − Old area = [f + f′Δx][g + g′Δx] − f·g" },
          { text: "Expand: = f·g + f·g′Δx + f′Δx·g + f′Δx·g′Δx − f·g" },
          { text: "Cancel f·g: = f·g′Δx + g·f′Δx + f′·g′·(Δx)²" },
          { text: "Divide by Δx: = f·g′ + g·f′ + f′·g′·Δx" },
          { text: "As Δx→0, the last term vanishes: ΔA/Δx → f·g′ + g·f′ = f′g + fg′ ✓" },
        ],
        why: {
          tag: "Why does the (Δx)² term vanish?",
          explanation: "The term f′·g′·(Δx)² divided by Δx gives f′·g′·Δx, which approaches 0 as Δx→0. In geometric terms: the tiny corner square of the rectangle has area proportional to (Δx)², which is second-order small. When you divide by Δx to get a rate, it becomes first-order small and disappears in the limit. Only the two strips (which are first-order in Δx) survive.",
        },
      },
    },
    {
      tag: "Conclusion",
      instruction: "Take the limit. Each piece converges separately. Write the final Product Rule.",
      math: "\\frac{d}{dx}[f \\cdot g] = \\lim_{\\Delta x\\to 0}f(x+\\Delta x)\\cdot g'(x) + g(x)\\cdot f'(x) = f'(x)\\cdot g(x) + f(x)\\cdot g'(x)",
      note: "Applied to our example: d/dx[x²·sin x] = 2x·sin x + x²·cos x. The first term is f′·g (derivative of x² times sin x), the second is f·g′ (x² times derivative of sin x).",
      why: {
        tag: "Full dependency chain of this proof",
        explanation: "Every step required something beneath it:",
        steps: [
          { text: "Product Rule  ← the theorem" },
          { text: "↳ Limit definition of derivative" },
          { text: "↳ Add-zero trick (additive identity axiom)" },
          { text: "↳ Factor by grouping (distributive law)" },
          { text: "↳ Split fraction over addition (distributive law of division)" },
          { text: "↳ Limit Sum Law + Limit Product Law" },
          { text: "↳ Differentiability implies continuity" },
          { text: "↳ Field axioms of real numbers" },
        ],
      },
    },
  ],
}

export default function ProductRuleProof() {
  return <SteppedProof kind="Proof · Product Rule" proof={PROOF} />
}
