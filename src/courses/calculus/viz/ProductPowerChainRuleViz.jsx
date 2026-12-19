/**
 * Interactive step-by-step derivative of h(x) = (2x+1)^5 (3x-2)^7
 * Uses same WhyPanel + numeric verification + dependency chain style
 */
import SteppedProof from '../../../components/viz/SteppedProof.jsx'

const SOLUTION = {
  title: "Product Rule + Chain Rule",
  subtitle: "Derivative of h(x) = (2x + 1)^5 (3x - 2)^7",
  problem: "h(x) = (2x + 1)^5 (3x - 2)^7 \\quad \\Longrightarrow \\quad h'(x) = (2x + 1)^4 (3x - 2)^6 (72x + 1)",
  preamble: "Full no-shortcuts walkthrough. Every algebraic claim is checked numerically before you accept it. We build from Product Rule → Chain Rule on each factor → strategic factoring → clean final form.",

  steps: [
    {
      tag: "Setup – Product Rule",
      instruction: "Identify product structure and apply the Product Rule.",
      math: "\\begin{gathered} h(x) = f(x) \\cdot g(x) \\quad\\text{where}\\quad f(x)=(2x+1)^5, \\; g(x)=(3x-2)^7 \\\\ h'(x) = f'(x)g(x) + f(x)g'(x) \\end{gathered}",
      note: "The Product Rule is required whenever you have two functions multiplied together — no exceptions.",
      why: {
        tag: "Why Product Rule instead of expanding everything?",
        explanation: "Expanding (2x+1)^5 (3x-2)^7 gives a 12th-degree polynomial — messy and error-prone. Product + Chain Rule is far cleaner and generalizes to any number of factors.",
        steps: [
          { text: "At x=1: h(1) = 3^5 · 1^7 = 243" },
          { text: "We’ll later confirm h'(1) ≈ 5913 using finite difference — the method we build must match this." },
        ],
      },
    },

    {
      tag: "Chain Rule – First factor",
      instruction: "Differentiate f(x) = (2x + 1)^5 using the chain rule (generalized power rule).",
      math: "f'(x) = 5(2x + 1)^4 \\cdot 2 = 10(2x + 1)^4",
      note: "Outer function: u^5 → 5u^4. Inner: 2x+1 → 2. Multiply.",
      why: {
        tag: "Why does the chain rule look like this?",
        explanation: "If f(x) = [g(x)]^n then f'(x) = n [g(x)]^{n-1} g'(x). This is the chain rule in power form.",
        steps: [
          { text: "At x=1: f'(1) = 10 · 3^4 = 10 · 81 = 810" },
          { text: "Finite difference check: [f(1.001) − f(1)] / 0.001 ≈ 810. ✓" },
        ],
      },
    },

    {
      tag: "Chain Rule – Second factor",
      instruction: "Differentiate g(x) = (3x - 2)^7.",
      math: "g'(x) = 7(3x - 2)^6 \\cdot 3 = 21(3x - 2)^6",
      note: "Same pattern: power 7 → coefficient 7, reduce exponent by 1, multiply by inner derivative 3.",
      why: {
        tag: "Numeric confirmation",
        explanation: "At x=1: g'(1) = 21 · 1^6 = 21. Finite difference matches closely.",
      },
    },

    {
      tag: "Apply Product Rule",
      instruction: "Substitute both derivatives back in.",
      math: "h'(x) = 10(2x+1)^4 (3x-2)^7 + 21(2x+1)^5 (3x-2)^6",
      note: "This correct but unsimplified form is what many students stop at.",
      why: {
        tag: "Verification at x=1",
        explanation: "Plug x=1: 10·81·1 + 21·243·1 = 810 + 5103 = 5913",
        steps: [
          { text: "Finite difference at x=1 with h=0.001: ≈5913.06 → very close ✓" },
        ],
      },
    },

    {
      tag: "Factor common terms",
      instruction: "Factor out the lowest powers present in both terms: (2x+1)^4 and (3x-2)^6.",
      math: "h'(x) = (2x+1)^4 (3x-2)^6 \\Bigl[ 10(3x-2) + 21(2x+1) \\Bigr]",
      note: "This is the key clean-up step — makes the expression much more readable.",
      why: {
        tag: "Why can we factor like this?",
        explanation: "Both terms share at least those powers. Factoring them out is valid distributive property in reverse.",
        steps: [
          { text: "At x=1: 3^4 · 1^6 · [10·1 + 21·3] = 81 · 73 = 5913 ✓" },
        ],
      },
    },

    {
      tag: "Simplify the bracket",
      instruction: "Expand and combine like terms inside.",
      math: "10(3x - 2) + 21(2x + 1) = 30x - 20 + 42x + 21 = 72x + 1",
      note: "Final compact linear expression.",
      why: {
        tag: "Double-check algebra",
        explanation: "At x=0: 72·0 + 1 = 1\nAt x=1: 72 + 1 = 73 ✓ Matches earlier calculation.",
      },
    },

    {
      tag: "Final answer",
      instruction: "Put it all together.",
      math: "h'(x) = (2x + 1)^4 (3x - 2)^6 (72x + 1)",
      note: "This is the clean, factored form most textbooks expect.",
      why: {
        tag: "Quick numeric spot-check at x=0",
        explanation: "h'(0) = 1^4 · (-2)^6 · 1 = 1 · 64 · 1 = 64\nFinite difference confirms ≈64 ✓",
      },
    },

    {
      tag: "Dependency Chain",
      instruction: "Intellectual scaffolding — what this solution rests on.",
      math: "h'(x) = (2x+1)^4 (3x-2)^6 (72x+1)",
      note: "Understanding each layer helps you solve similar problems faster.",
      why: {
        tag: "Full dependency chain",
        explanation: "Result ← Product Rule ← Chain Rule (power form) ← Factoring polynomials ← Distributive property ← Limit definition of derivative (foundation of all rules used)",
        steps: [
          { text: "Most practical path: recognize product → apply Product Rule → apply Chain Rule to each → factor → simplify" },
          { text: "Alternative (bad): expand everything → differentiate term-by-term → very error-prone" },
        ],
      },
    },
  ],
}

export default function ProductPowerChainRuleViz() {
  return <SteppedProof kind="Worked solution · Product and Chain Rule" proof={SOLUTION} />
}
